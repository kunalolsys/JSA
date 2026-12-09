import User from "../models/User.model.js";
import Role from "../models/Role.model.js";
import { hashPassword } from "../utils/password.js";
import { getPagination, getMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/sanitize.js";
import ApiError from "../utils/ApiError.js";
import { writeAudit } from "../utils/auditLogger.js";
import { softDelete, restore } from "../utils/softDelete.js";
import { notify } from "../utils/notification.service.js";
import { validatePermissionList } from "../constants/permissions.js";

const isSuperAdminRole = (role) =>
  /^super\s*admin$/i.test(String(role?.name || ""));

async function getSuperAdminRoleIds() {
  return Role.find({ name: /^super\s*admin$/i }).distinct("_id");
}

export async function createUser(data, req) {
  if (data.password !== data.confirmPassword)
    throw new ApiError(400, "Password and confirmPassword do not match");

  const targetRole = await Role.findById(data.role).lean();
  if (!targetRole || isSuperAdminRole(targetRole)) {
    throw new ApiError(403, "Cannot assign Super Admin role");
  }

  const validGranted = validatePermissionList(data.grantedPermissions || []);
  const validRevoked = validatePermissionList(data.revokedPermissions || []);

  const { confirmPassword, password, ...rest } = data;
  const user = await User.create({
    ...rest,
    grantedPermissions: validGranted,
    revokedPermissions: validRevoked,
    password: await hashPassword(password),
    createdBy: req.user._id,
  });

  await writeAudit({
    req,
    module: "users",
    entityType: "User",
    entityId: user._id,
    action: "CREATE",
    newValues: { fullName: user.fullName, email: user.email, role: user.role },
  });

  await notify({
    event: "USER_CREATED",
    subject: "JSA CRM account created",
    message: `Account created for ${user.fullName} (${user.email})`,
    emailTo: [user.email],
  }).catch(() => {});

  return User.findById(user._id).populate("role").select("-password");
}

export async function listUsers(query) {
  const { page, limit, skip } = getPagination(query);
  const superAdminRoleIds = await getSuperAdminRoleIds();

  const filter = {
    isDeleted: false,
    ...(superAdminRoleIds.length ? { role: { $nin: superAdminRoleIds } } : {}),
  };

  if (query.search) {
    const re = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { fullName: re },
      { email: re },
      { phoneNumber: re },
      { sources: re },
    ];
  }

  const [data, total] = await Promise.all([
    User.find(filter)
      .select("-password")
      .populate({
        path: "role",
        select: "name permissions",
        populate: { path: "permissions", select: "name module action" },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return { data, meta: getMeta(page, limit, total) };
}

export async function getUser(id) {
  const u = await User.findOne({ _id: id, isDeleted: false })
    .select("-password")
    .populate({
      path: "role",
      select: "name permissions",
      populate: { path: "permissions", select: "name module action" },
    });
  if (!u || isSuperAdminRole(u.role))
    throw new ApiError(404, "Sales agent not found");
  return u;
}

export async function updateUser(id, data, req) {
  if (data.password && data.password !== data.confirmPassword)
    throw new ApiError(400, "Password confirmation mismatch");

  const old = await User.findOne({ _id: id, isDeleted: false })
    .select("-password")
    .populate("role", "name")
    .lean();
  if (!old || isSuperAdminRole(old.role))
    throw new ApiError(404, "Sales agent not found");

  if (data.role) {
    const nextRole = await Role.findById(data.role).lean();
    if (!nextRole || isSuperAdminRole(nextRole)) {
      throw new ApiError(403, "Cannot assign Super Admin role");
    }
  }

  const patch = { ...data, updatedBy: req.user._id };
  delete patch.confirmPassword;
  if (patch.password) {
    patch.password = await hashPassword(patch.password);
  } else {
    delete patch.password;
  }
  if (data.grantedPermissions !== undefined) {
    patch.grantedPermissions = validatePermissionList(data.grantedPermissions);
  }
  if (data.revokedPermissions !== undefined) {
    patch.revokedPermissions = validatePermissionList(data.revokedPermissions);
  }

  const updated = await User.findByIdAndUpdate(
    id,
    { $set: patch },
    { new: true, runValidators: true },
  )
    .select("-password")
    .populate({
      path: "role",
      select: "name permissions",
      populate: { path: "permissions", select: "name module action" },
    });

  await writeAudit({
    req,
    module: "users",
    entityType: "User",
    entityId: id,
    action: "UPDATE",
    oldValues: old,
    newValues: updated.toObject(),
  });

  return updated;
}

export async function deleteUser(id, req) {
  const existing = await User.findOne({ _id: id, isDeleted: false })
    .populate("role", "name")
    .lean();
  if (!existing || isSuperAdminRole(existing.role))
    throw new ApiError(404, "Sales agent not found");

  const doc = await softDelete(
    User,
    id,
    req.user._id,
    req.body?.deletionReason,
  );
  if (!doc) throw new ApiError(404, "Sales agent not found");

  await writeAudit({
    req,
    module: "users",
    entityType: "User",
    entityId: id,
    action: "DELETE",
    description: req.body?.deletionReason || "Soft deleted",
  });

  return doc;
}

export async function restoreUser(id, req) {
  const doc = await restore(User, id, req.user._id);
  if (!doc) throw new ApiError(404, "Deleted sales agent not found");
  await writeAudit({
    req,
    module: "users",
    entityType: "User",
    entityId: id,
    action: "RESTORE",
  });
  return doc;
}

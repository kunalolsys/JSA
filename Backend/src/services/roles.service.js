import Model from "../models/Role.model.js";
import Permission from "../models/Permission.model.js";
import ApiError from "../utils/ApiError.js";
import { masterService } from "./master.service.js";
import { getPagination, getMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/sanitize.js";

const excludeSuperAdmin = { name: { $not: /^super\s*admin$/i } };
const base = masterService(Model, "name", "Role", excludeSuperAdmin);

async function validatePermissionIds(permissionIds = []) {
  if (!Array.isArray(permissionIds)) {
    throw new ApiError(400, "permissions must be an array");
  }
  const uniqueIds = Array.from(new Set(permissionIds.map(String).filter(Boolean)));
  if (uniqueIds.length === 0) return [];
  const validDocs = await Permission.find({
    _id: { $in: uniqueIds },
    isDeleted: false,
  })
    .select("_id")
    .lean();
  if (validDocs.length !== uniqueIds.length) {
    throw new ApiError(400, "One or more invalid permission IDs provided.");
  }
  return validDocs.map((d) => d._id);
}

export default {
  ...base,
  async list(q = {}) {
    const { page, limit, skip } = getPagination(q);
    const f = { isDeleted: false, ...excludeSuperAdmin };
    if (q.search) {
      f.$and = [{ name: new RegExp(escapeRegex(q.search), "i") }];
    }
    const [data, total] = await Promise.all([
      Model.find(f)
        .populate("permissions", "name module action")
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Model.countDocuments(f),
    ]);
    return { data, meta: getMeta(page, limit, total) };
  },
  async create(data, req) {
    const clean = { ...data };
    if (clean.permissions !== undefined) {
      clean.permissions = await validatePermissionIds(clean.permissions);
    }
    return base.create(clean, req);
  },
  async update(id, data, req) {
    const clean = { ...data };
    if (clean.permissions !== undefined) {
      clean.permissions = await validatePermissionIds(clean.permissions);
    }
    return base.update(id, clean, req);
  },
};

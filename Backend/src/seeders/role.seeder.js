import Role from "../models/Role.model.js";
import Permission from "../models/Permission.model.js";
import User from "../models/User.model.js";
import { VALID_PERMISSION_MAP } from "../constants/permissions.js";
import { hashPassword } from "../utils/password.js";
import { env } from "../config/env.js";
import logger from "../utils/logger.js";

const SYSTEM_ROLES = [
  "Admin",
  "Proxy",
  "Sales Manager",
  "Sales Person",
  "Super Admin",
  "Viewer",
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function syncCanonicalPermissions() {
  // Soft-delete any legacy/typo permissions not in canonical registry
  await Permission.updateMany(
    { name: { $nin: Array.from(VALID_PERMISSION_MAP.keys()) }, isDeleted: false },
    { $set: { isDeleted: true } },
  );

  // Backfill module & action fields on existing active permissions if missing
  const existingActive = await Permission.find({ isDeleted: false });
  for (const doc of existingActive) {
    const entry = VALID_PERMISSION_MAP.get(doc.name);
    if (entry && (!doc.module || !doc.action)) {
      doc.module = entry.module;
      doc.action = entry.action;
      if (!doc.description) {
        doc.description = `${entry.moduleLabel} (${entry.action})`;
      }
      await doc.save();
    }
  }

  // Only seed default permissions on fresh database (when 0 active permissions exist)
  if (existingActive.length === 0) {
    const ops = [];
    for (const entry of VALID_PERMISSION_MAP.values()) {
      ops.push({
        updateOne: {
          filter: { module: entry.module, action: entry.action },
          update: {
            $set: {
              name: entry.name,
              module: entry.module,
              action: entry.action,
              description: `${entry.moduleLabel} (${entry.action})`,
              isDeleted: false,
            },
          },
          upsert: true,
        },
      });
    }
    if (ops.length > 0) {
      await Permission.bulkWrite(ops);
    }
  }
}

export async function seedSystemRoles() {
  await syncCanonicalPermissions();

  const allPerms = await Permission.find({ isDeleted: false }).select("_id").lean();

  for (const roleName of SYSTEM_ROLES) {
    const exists = await Role.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(roleName)}$`, "i") },
      isDeleted: { $ne: true },
    });

    if (!exists) {
      await Role.create({
        name: roleName,
        permissions: roleName.toLowerCase() === "super admin" ? allPerms.map((p) => p._id) : [],
        isActive: true,
        isDeleted: false,
      });
      logger.info(`[Seeder] Created missing system role: "${roleName}"`);
    } else if (roleName.toLowerCase() === "super admin") {
      exists.permissions = allPerms.map((p) => p._id);
      await exists.save();
    }
  }

  if (env.SUPER_ADMIN_EMAIL && env.SUPER_ADMIN_PASSWORD) {
    const existingAdmin = await User.findOne({
      email: env.SUPER_ADMIN_EMAIL.toLowerCase(),
      isDeleted: false,
    });

    if (!existingAdmin) {
      const superAdminRole = await Role.findOne({
        name: { $regex: /^super admin$/i },
        isDeleted: { $ne: true },
      });

      if (superAdminRole) {
        await User.create({
          role: superAdminRole._id,
          fullName: env.SUPER_ADMIN_NAME || "JSA Super Admin",
          email: env.SUPER_ADMIN_EMAIL.toLowerCase(),
          password: await hashPassword(env.SUPER_ADMIN_PASSWORD),
          sources: ["All"],
          isActive: true,
        });
        logger.info(`[Seeder] Created default Super Admin user: ${env.SUPER_ADMIN_EMAIL}`);
      }
    }
  }
}

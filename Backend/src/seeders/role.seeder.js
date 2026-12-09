import Role from "../models/Role.model.js";
import Permission from "../models/Permission.model.js";
import User from "../models/User.model.js";
import { PERMISSIONS } from "../constants/permissions.js";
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

export async function seedSystemRoles() {
  await Permission.bulkWrite(
    PERMISSIONS.map((name) => ({
      updateOne: {
        filter: { name },
        update: { $setOnInsert: { name, isDeleted: false } },
        upsert: true,
      },
    })),
  );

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

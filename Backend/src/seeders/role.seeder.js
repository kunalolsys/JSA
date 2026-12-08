import Role from "../models/Role.model.js";
import User from "../models/User.model.js";
import { hashPassword } from "../utils/password.js";
import { env } from "../config/env.js";
import logger from "../utils/logger.js";

// Exact roles from dropdown
const SYSTEM_ROLES = [
  "Admin",
  "Proxy",
  "Sales Manager",
  "Sales Person",
  "Super admin",
  "Viewer",
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function seedSystemRoles() {
  for (const roleName of SYSTEM_ROLES) {
    // Case-insensitive check taaki duplicate na bane aur existing role modify na ho
    const exists = await Role.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(roleName)}$`, "i") },
      isDeleted: { $ne: true },
    });

    if (!exists) {
      await Role.create({
        name: roleName,
        permissions: [],
        isActive: true,
        isDeleted: false,
      });
      logger.info(`[Seeder] Created missing system role: "${roleName}"`);
    }
  }

  // Optional: Ensure Super Admin user exists (only creates if email doesn't exist)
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
        logger.info(
          `[Seeder] Created default Super Admin user: ${env.SUPER_ADMIN_EMAIL}`,
        );
      }
    }
  }
}

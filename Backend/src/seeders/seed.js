import mongoose from "mongoose";
import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import Permission from "../models/Permission.model.js";
import Role from "../models/Role.model.js";
import User from "../models/User.model.js";
import { PERMISSIONS } from "../constants/permissions.js";
import { hashPassword } from "../utils/password.js";
await connectDB();
try {
  const docs = await Permission.bulkWrite(
    PERMISSIONS.map((name) => ({
      updateOne: {
        filter: { name },
        update: { $setOnInsert: { name } },
        upsert: true,
      },
    })),
  );
  const all = await Permission.find({ isDeleted: false })
    .select("_id name")
    .lean();
  let role = await Role.findOne({ name: "Super Admin" });
  if (!role)
    role = await Role.create({
      name: "Super Admin",
      permissions: all.map((p) => p._id),
    });
  else {
    role.permissions = all.map((p) => p._id);
    await role.save();
  }
  const email = env.SUPER_ADMIN_EMAIL.toLowerCase();
  let user = await User.findOne({ email });
  if (!user)
    await User.create({
      role: role._id,
      fullName: env.SUPER_ADMIN_NAME,
      email,
      password: await hashPassword(env.SUPER_ADMIN_PASSWORD),
      isActive: true,
    });
  console.log("Seed complete. Super Admin:", email);
} finally {
  await disconnectDB();
}

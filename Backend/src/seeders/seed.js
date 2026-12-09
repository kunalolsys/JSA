import { connectDB, disconnectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { seedSystemRoles } from "./role.seeder.js";

await connectDB();
try {
  await seedSystemRoles();
  console.log("Seed complete. Super Admin:", env.SUPER_ADMIN_EMAIL?.toLowerCase());
} finally {
  await disconnectDB();
}

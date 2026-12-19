import { createServer } from "node:http";
import { Server } from "socket.io";
import app from "./src/app.js";
import { connectDB, disconnectDB } from "./src/config/db.js";
import { env } from "./src/config/env.js";
import logger from "./src/utils/logger.js";
import { seedSystemRoles } from "./src/seeders/role.seeder.js";

const server = createServer(app);

const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});

io.on("connection", (socket) => {
  logger.info({ socketId: socket.id }, "Socket client connected");
});

app.set("io", io);

await connectDB();
await seedSystemRoles();

server.listen(env.PORT, "0.0.0.0", () => {
  logger.info({ port: env.PORT }, "JSA CRM API + Socket.IO listening");
});

let shuttingDown = false;
const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "Graceful shutdown started");

  io.close();
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (err) => {
  logger.error({ err }, "Unhandled rejection");
  shutdown("unhandledRejection");
});
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught exception");
  shutdown("uncaughtException");
});

import { Router } from "express";
import * as c from "../controllers/lead.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { checkPermission } from "../middlewares/rbac.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";
import { verifyWebhookSecret } from "../middlewares/webhookAuth.middleware.js";
const r = Router();
r.get("/next-code", checkPermission("lead-create"), asyncHandler(c.nextCode));
r.get(
  "/import/template",
  checkPermission("lead-import"),
  asyncHandler(c.template),
);
r.post(
  "/import",
  checkPermission("lead-import"),
  upload.single("file"),
  asyncHandler(c.importFile),
);
r.get("/", checkPermission("lead-list"), asyncHandler(c.list));
r.post("/", checkPermission("lead-create"), asyncHandler(c.create));
r.put("/:id", checkPermission("lead-update"), asyncHandler(c.update));
r.delete("/:id", checkPermission("lead-delete"), asyncHandler(c.remove));
r.patch(
  "/:id/restore",
  checkPermission("lead-restore"),
  asyncHandler(c.restore),
);
// r.post(
//   "/webhook",
//   verifyWebhookSecret,
//   asyncHandler(c.ingestWebhook),
// );
export default r;

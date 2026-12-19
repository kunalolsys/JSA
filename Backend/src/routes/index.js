import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import auth from "./auth.routes.js";
import users from "./user.routes.js";
import leads from "./lead.routes.js";
import reports from "./report.routes.js";
import audit from "./audit.routes.js";
import permissions from "./permissions.routes.js";
import roles from "./roles.routes.js";
import tags from "./tags.routes.js";
import categories from "./categories.routes.js";
import businessCategories from "./business-categories.routes.js";
import { verifyWebhookSecret } from "../middlewares/webhookAuth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ingestWebhook } from "../controllers/lead.controller.js";
import publicForms from "./publicForm.routes.js";
import formBuilder from "./formBuilder.routes.js";
const r = Router();
r.use("/auth", auth);
r.post(
  "/leads/webhook",
  verifyWebhookSecret,
  asyncHandler(ingestWebhook),
);
r.use("/public", publicForms);
r.use(authenticate);
r.use("/sales-agents", users);
r.use("/permissions", permissions);
r.use("/roles", roles);
r.use("/tags", tags);
r.use("/categories", categories);
r.use("/business-categories", businessCategories);
r.use("/leads", leads);
r.use("/reports", reports);
r.use("/audit-logs", audit);
r.use("/form-builder", formBuilder);
export default r;

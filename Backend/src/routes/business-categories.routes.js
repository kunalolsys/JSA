import { Router } from "express";
import service from "../services/business-categories.service.js";
import { makeMasterController } from "../controllers/master.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { checkPermission } from "../middlewares/rbac.middleware.js";
const r = Router();
const c = makeMasterController(service, "BusinessCategory");
r.get(
  "/dropdown",
  checkPermission("business-category-list"),
  asyncHandler(c.dropdown),
);
r.get("/", checkPermission("business-category-list"), asyncHandler(c.list));
r.post(
  "/",
  checkPermission("business-category-create"),
  asyncHandler(c.create),
);
r.get("/:id", checkPermission("business-category-list"), asyncHandler(c.get));
r.put(
  "/:id",
  checkPermission("business-category-update"),
  asyncHandler(c.update),
);
r.delete(
  "/:id",
  checkPermission("business-category-delete"),
  asyncHandler(c.remove),
);
r.patch(
  "/:id/restore",
  checkPermission("business-category-update"),
  asyncHandler(c.restore),
);
export default r;

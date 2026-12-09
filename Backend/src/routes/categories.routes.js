import { Router } from "express";
import service from "../services/categories.service.js";
import { makeMasterController } from "../controllers/master.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { checkPermission } from "../middlewares/rbac.middleware.js";
const r = Router();
const c = makeMasterController(service, "Category");
r.get("/dropdown", checkPermission("category-list"), asyncHandler(c.dropdown));
r.get("/", checkPermission("category-list"), asyncHandler(c.list));
r.post("/", checkPermission("category-create"), asyncHandler(c.create));
r.get("/:id", checkPermission("category-list"), asyncHandler(c.get));
r.put("/:id", checkPermission("category-update"), asyncHandler(c.update));
r.delete("/:id", checkPermission("category-delete"), asyncHandler(c.remove));
r.patch(
  "/:id/restore",
  checkPermission("category-update"),
  asyncHandler(c.restore),
);
export default r;

import { Router } from "express";
import service from "../services/roles.service.js";
import Permission from "../models/Permission.model.js";
import { MODULE_MATRIX } from "../constants/permissions.js";
import { makeMasterController } from "../controllers/master.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { checkPermission } from "../middlewares/rbac.middleware.js";
import { success } from "../utils/ApiResponse.js";

const r = Router();
const c = makeMasterController(service, "Role");

r.get("/matrix", asyncHandler(async (req, res) => {
  const permissions = await Permission.find({ isDeleted: false }).select("_id name").lean();
  return success(res, "Role module matrix fetched", { modules: MODULE_MATRIX, permissions });
}));

r.get("/dropdown", checkPermission("role-list"), asyncHandler(c.dropdown));
r.get("/", checkPermission("role-list"), asyncHandler(c.list));
r.post("/", checkPermission("role-create"), asyncHandler(c.create));
r.get("/:id", checkPermission("role-list"), asyncHandler(c.get));
r.put("/:id", checkPermission("role-edit"), asyncHandler(c.update));
r.delete("/:id", checkPermission("role-delete"), asyncHandler(c.remove));
r.patch("/:id/restore", checkPermission("role-edit"), asyncHandler(c.restore));
export default r;

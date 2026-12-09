import { Router } from "express";
import service from "../services/permissions.service.js";
import { makeMasterController } from "../controllers/master.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { checkPermission } from "../middlewares/rbac.middleware.js";
import { success } from "../utils/ApiResponse.js";

const r = Router();
const c = makeMasterController(service, "Permission");

r.get(
  "/meta",
  checkPermission("permission-list"),
  asyncHandler(async (_req, res) => {
    const meta = await service.getMetaOptions();
    return success(res, "Permission module & action options fetched", meta);
  }),
);
r.get(
  "/dropdown",
  checkPermission("permission-list"),
  asyncHandler(c.dropdown),
);
r.get("/", checkPermission("permission-list"), asyncHandler(c.list));
r.post("/", checkPermission("permission-create"), asyncHandler(c.create));
r.get("/:id", checkPermission("permission-list"), asyncHandler(c.get));
r.put("/:id", checkPermission("permission-update"), asyncHandler(c.update));
r.delete("/:id", checkPermission("permission-delete"), asyncHandler(c.remove));
r.patch(
  "/:id/restore",
  checkPermission("permission-update"),
  asyncHandler(c.restore),
);
export default r;

import { Router } from "express";
import * as c from "../controllers/report.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { checkPermission } from "../middlewares/rbac.middleware.js";
const r = Router();
r.get("/due-payments", checkPermission("report-view"), asyncHandler(c.due));
r.post("/filter", checkPermission("report-view"), asyncHandler(c.filter));
r.post("/export", checkPermission("lead-export"), asyncHandler(c.exportFile));
export default r;

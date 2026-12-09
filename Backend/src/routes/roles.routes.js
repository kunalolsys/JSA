import { Router } from "express";
import service from "../services/roles.service.js";
import Permission from "../models/Permission.model.js";
import { MODULE_MATRIX, ALLOWED_ACTIONS } from "../constants/permissions.js";
import { makeMasterController } from "../controllers/master.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { checkPermission } from "../middlewares/rbac.middleware.js";
import { success } from "../utils/ApiResponse.js";

const r = Router();
const c = makeMasterController(service, "Role");

const ACTION_ORDER = ALLOWED_ACTIONS.map((a) => a.key);
const MODULE_LABEL_MAP = new Map(MODULE_MATRIX.map((m) => [m.key, m.label]));

r.get("/matrix", asyncHandler(async (_req, res) => {
  const permissions = await Permission.find({ isDeleted: false })
    .select("_id name module action description")
    .lean();

  // Group active DB permissions dynamically by module so Permissions Master changes reflect live
  const grouped = new Map();
  for (const mod of MODULE_MATRIX) {
    grouped.set(mod.key, {
      key: mod.key,
      label: mod.label,
      actions: [],
    });
  }

  for (const p of permissions) {
    const modKey = p.module || String(p.name || "").split("-").slice(0, -1).join("-");
    const actKey = p.action || String(p.name || "").split("-").pop();
    if (!modKey || !actKey) continue;

    if (!grouped.has(modKey)) {
      grouped.set(modKey, {
        key: modKey,
        label: MODULE_LABEL_MAP.get(modKey) || modKey,
        actions: [],
      });
    }
    const entry = grouped.get(modKey);
    if (!entry.actions.includes(actKey)) {
      entry.actions.push(actKey);
    }
  }

  const modules = Array.from(grouped.values())
    .filter((m) => m.actions.length > 0)
    .map((m) => ({
      ...m,
      actions: m.actions.sort(
        (a, b) => ACTION_ORDER.indexOf(a) - ACTION_ORDER.indexOf(b)
      ),
    }));

  return success(res, "Role module matrix fetched", { modules, permissions });
}));

r.get("/dropdown", checkPermission("role-list"), asyncHandler(c.dropdown));
r.get("/", checkPermission("role-list"), asyncHandler(c.list));
r.post("/", checkPermission("role-create"), asyncHandler(c.create));
r.get("/:id", checkPermission("role-list"), asyncHandler(c.get));
r.put("/:id", checkPermission("role-update"), asyncHandler(c.update));
r.delete("/:id", checkPermission("role-delete"), asyncHandler(c.remove));
r.patch("/:id/restore", checkPermission("role-update"), asyncHandler(c.restore));
export default r;

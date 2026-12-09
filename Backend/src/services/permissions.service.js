import Model from "../models/Permission.model.js";
import ApiError from "../utils/ApiError.js";
import { masterService } from "./master.service.js";
import { getPagination, getMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/sanitize.js";
import { writeAudit } from "../utils/auditLogger.js";
import {
  MODULE_MATRIX,
  ALLOWED_ACTIONS,
  normalizePermissionInput,
} from "../constants/permissions.js";

const base = masterService(Model, "name", "Permission");

export default {
  ...base,
  async list(q = {}) {
    const { page, limit, skip } = getPagination(q);
    const f = { isDeleted: false };
    if (q.module) f.module = String(q.module).trim().toLowerCase();
    if (q.search) {
      const re = new RegExp(escapeRegex(q.search), "i");
      f.$or = [{ name: re }, { module: re }, { action: re }, { description: re }];
    }
    const [data, total] = await Promise.all([
      Model.find(f)
        .sort({ module: 1, action: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Model.countDocuments(f),
    ]);
    return { data, meta: getMeta(page, limit, total) };
  },

  async getMetaOptions() {
    return {
      modules: MODULE_MATRIX,
      actions: ALLOWED_ACTIONS,
    };
  },

  async create(data, req) {
    // Supports either { module, actions: ["view", "create", "update"] } OR { module, action } OR { name }
    const actionList = Array.isArray(data.actions) && data.actions.length > 0
      ? data.actions
      : data.action
        ? [data.action]
        : data.name
          ? [data.name]
          : [];

    if (actionList.length === 0) {
      throw new ApiError(400, "Please select a module and at least one action.");
    }

    const createdDocs = [];
    for (const actItem of actionList) {
      const input = data.module && typeof actItem === "string" && !actItem.includes("-")
        ? { module: data.module, action: actItem }
        : actItem;
      const normalized = normalizePermissionInput(input);

      const existing = await Model.findOne({
        module: normalized.module,
        action: normalized.action,
      });

      if (existing && !existing.isDeleted) {
        if (actionList.length === 1) {
          throw new ApiError(
            409,
            `Permission "${normalized.name}" already exists for ${normalized.moduleLabel}.`
          );
        }
        continue;
      }

      if (existing && existing.isDeleted) {
        existing.isDeleted = false;
        existing.deletedAt = null;
        existing.deletedBy = null;
        existing.name = normalized.name;
        existing.description =
          data.description?.trim() ||
          `${normalized.moduleLabel} (${normalized.action})`;
        existing.updatedBy = req.user._id;
        await existing.save();
        createdDocs.push(existing);
      } else {
        const doc = await Model.create({
          name: normalized.name,
          module: normalized.module,
          action: normalized.action,
          description:
            data.description?.trim() ||
            `${normalized.moduleLabel} (${normalized.action})`,
          createdBy: req.user._id,
        });
        createdDocs.push(doc);
      }
    }

    if (createdDocs.length === 0) {
      throw new ApiError(409, "All selected permissions already exist for this module.");
    }

    await writeAudit({
      req,
      module: "Permission",
      entityType: "Permission",
      entityId: createdDocs[0]._id,
      action: "CREATE",
      newValues: {
        permissions: createdDocs.map((d) => d.name),
      },
    });

    return createdDocs.length === 1 ? createdDocs[0] : createdDocs;
  },

  async update(id, data, req) {
    const old = await base.get(id);
    const input =
      data.module || data.action
        ? {
            module: data.module || old.module,
            action: data.action || old.action,
          }
        : data.name
          ? data.name
          : { module: old.module, action: old.action };

    const normalized = normalizePermissionInput(input);

    const dup = await Model.findOne({
      _id: { $ne: id },
      module: normalized.module,
      action: normalized.action,
      isDeleted: false,
    });
    if (dup) {
      throw new ApiError(
        409,
        `Permission "${normalized.name}" already exists.`
      );
    }

    return base.update(
      id,
      {
        name: normalized.name,
        module: normalized.module,
        action: normalized.action,
        description:
          data.description !== undefined
            ? data.description
            : `${normalized.moduleLabel} (${normalized.action})`,
      },
      req,
    );
  },
};

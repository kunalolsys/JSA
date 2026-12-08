import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";
import Lead from "../models/Lead.model.js";
import ImportHistory from "../models/ImportHistory.model.js";
import { nextLeadCode, previewLeadCode } from "../utils/codeGenerator.js";
import { getPagination, getMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/sanitize.js";
import ApiError from "../utils/ApiError.js";
import { writeAudit } from "../utils/auditLogger.js";
import { restore as restoreSoftDeleted } from "../utils/softDelete.js";
import { notify } from "../utils/notification.service.js";
export { previewLeadCode };
export async function createLead(data, req) {
  const code = await nextLeadCode();
  const lead = await Lead.create({ ...data, code, createdBy: req.user._id });
  await writeAudit({
    req,
    module: "leads",
    entityType: "Lead",
    entityId: lead._id,
    action: "CREATE",
    newValues: lead.toObject(),
  });
  await notify({
    event: "LEAD_CREATED",
    subject: "New JSA CRM lead",
    message: `New lead ${lead.code}: ${lead.businessOwnerName || lead.companyName}`,
  }).catch(() => {});
  return lead;
}
export async function listLeads(q = {}) {
  const { page, limit, skip } = getPagination(q);
  const f = { isDeleted: false };
  if (q.search) {
    const re = new RegExp(escapeRegex(q.search), "i");
    f.$or = [
      "businessOwnerName",
      "email",
      "whatsappNumber",
      "mobileNumber",
      "companyName",
      "code",
    ].map((k) => ({ [k]: re }));
  }
  if (q.source) f.source = q.source;
  if (q.leadType) f.leadType = q.leadType;
  if (q.assignedSalesPerson) f.assignedSalesPerson = q.assignedSalesPerson;
  const [data, total] = await Promise.all([
    Lead.find(f)
      .populate("assignedSalesPerson", "fullName email")
      .populate("businessCategory", "categoryName")
      .populate("category", "name")
      .select("-__v")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Lead.countDocuments(f),
  ]);
  return { data, meta: getMeta(page, limit, total) };
}
export async function updateLead(id, data, req) {
  const old = await Lead.findOne({ _id: id, isDeleted: false }).lean();
  if (!old) throw new ApiError(404, "Lead not found");
  const updated = await Lead.findByIdAndUpdate(
    id,
    { $set: { ...data, updatedBy: req.user._id } },
    { new: true, runValidators: true },
  );
  await writeAudit({
    req,
    module: "leads",
    entityType: "Lead",
    entityId: id,
    action: "UPDATE",
    oldValues: old,
    newValues: updated.toObject(),
  });
  return updated;
}
export async function deleteLead(id, req) {
  const doc = await Lead.findOneAndUpdate(
    { _id: id, isDeleted: false },
    {
      $set: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: req.user._id,
        deletionReason: req.body?.deletionReason || null,
        updatedBy: req.user._id,
      },
    },
    { new: true },
  );
  if (!doc) throw new ApiError(404, "Lead not found");
  await writeAudit({
    req,
    module: "leads",
    entityType: "Lead",
    entityId: id,
    action: "DELETE",
    description: req.body?.deletionReason || "",
  });
  return doc;
}
export async function importLeads(file, req) {
  if (!file) throw new ApiError(400, "Import file is required");
  const wb = xlsx.readFile(file.path);
  const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
    defval: "",
  });
  let insertedCount = 0,
    skippedCount = 0;
  const errors = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const whatsappNumber = String(
      r.whatsappNumber || r.whatsapp_number || "",
    ).trim();
    const designation = String(r.designation || "").trim();
    if (!whatsappNumber || !designation) {
      skippedCount++;
      errors.push({
        row: i + 2,
        reason: "whatsappNumber and designation are required",
      });
      continue;
    }
    try {
      const code = await nextLeadCode();
      await Lead.create({
        code,
        whatsappNumber,
        designation,
        source: r.source || "",
        businessOwnerName: r.businessOwnerName || "",
        email: r.email || "",
        mobileNumber: r.mobileNumber || "",
        companyName: r.companyName || "",
        createdBy: req.user._id,
      });
      insertedCount++;
    } catch (e) {
      skippedCount++;
      errors.push({ row: i + 2, reason: e.message });
    }
  }
  const history = await ImportHistory.create({
    filename: path.basename(file.originalname),
    uploadedBy: req.user._id,
    totalRows: rows.length,
    insertedCount,
    skippedCount,
    failedCount: errors.length,
    errors,
    status: "completed",
  });
  await writeAudit({
    req,
    module: "leads",
    entityType: "ImportHistory",
    entityId: history._id,
    action: "IMPORT",
    newValues: { totalRows: rows.length, insertedCount, skippedCount },
  });
  fs.unlink(file.path, () => {});
  return { insertedCount, skippedCount, errors, importId: history._id };
}

export async function restoreLead(id, req) {
  const doc = await restoreSoftDeleted(Lead, id, req.user._id);
  if (!doc) throw new ApiError(404, "Deleted lead not found");
  await writeAudit({
    req,
    module: "leads",
    entityType: "Lead",
    entityId: id,
    action: "RESTORE",
  });
  return doc;
}

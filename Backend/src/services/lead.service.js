import fs from "node:fs";
import path from "node:path";
import xlsx from "xlsx";
import Lead from "../models/Lead.model.js";
import BusinessCategory from "../models/BusinessCategory.model.js";
import Category from "../models/Category.model.js";
import Tag from "../models/Tag.model.js";
import User from "../models/User.model.js";
import Counter from "../models/Counter.model.js";
import ImportHistory from "../models/ImportHistory.model.js";
import { nextLeadCode, previewLeadCode } from "../utils/codeGenerator.js";
import { getPagination, getMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/sanitize.js";
import ApiError from "../utils/ApiError.js";
import { writeAudit } from "../utils/auditLogger.js";
import { restore as restoreSoftDeleted } from "../utils/softDelete.js";
import { notify } from "../utils/notification.service.js";

export { previewLeadCode };

function parseEntryDate(val) {
  if (!val) return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) return val;
  const s = String(val).trim();
  const m = s.match(
    /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(\d{1,2}):(\d{2})(?:\s*(AM|PM))?)?$/i
  );
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]) - 1;
    const year = Number(m[3]);
    let hour = m[4] ? Number(m[4]) : 0;
    const min = m[5] ? Number(m[5]) : 0;
    const ampm = (m[6] || "").toUpperCase();
    if (ampm === "PM" && hour < 12) hour += 12;
    if (ampm === "AM" && hour === 12) hour = 0;
    const d = new Date(year, month, day, hour, min);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const fallback = new Date(s);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function normalizeRow(rawRow) {
  const map = {};
  for (const [k, v] of Object.entries(rawRow || {})) {
    const cleanKey = String(k).toLowerCase().replace(/[^a-z0-9]/g, "");
    map[cleanKey] = v;
  }
  return map;
}

function pick(normRow, ...keys) {
  for (const k of keys) {
    const val = normRow[k];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return String(val).trim();
    }
  }
  return "";
}

function extractWriteErrorReason(we) {
  return (
    we?.err?.errmsg ||
    we?.err?.message ||
    we?.errmsg ||
    we?.message ||
    (typeof we === "object" ? JSON.stringify(we) : String(we))
  );
}

export async function createLead(data, req = {}) {
  const code = await nextLeadCode();
  const actorId = req?.user?._id || process.env.SYSTEM_USER_ID || null;

  const payload = {
    ...data,
    whatsappNumber: String(data.whatsappNumber || "").trim() || "N/A",
    designation: String(data.designation || "").trim() || "N/A",
    code,
    ...(actorId ? { createdBy: actorId } : {}),
  };

  const lead = await Lead.create(payload);

  if (req?.user?._id) {
    await writeAudit({
      req,
      module: "leads",
      entityType: "Lead",
      entityId: lead._id,
      action: "CREATE",
      newValues: lead.toObject(),
    });
  }

  await notify({
    event: "LEAD_CREATED",
    subject: "New JSA CRM lead",
    message: `New lead ${lead.code}: ${lead.businessOwnerName || lead.companyName}`,
  }).catch(() => { });

  // Real-time UI push (agar Socket.IO app par attached hai)
  const io = req?.app?.get?.("io");
  if (io) {
    io.emit("lead:created", lead.toObject());
  }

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
      .populate("tags", "name")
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

  // Drop old parallel array index if present in MongoDB
  await Lead.collection.dropIndex("tags_1_categories_1").catch(() => { });
  await Lead.syncIndexes().catch(() => { });

  try {
    const wb = xlsx.readFile(file.path, { raw: false });
    const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
      defval: "",
      raw: false,
    });

    if (!rows || rows.length === 0) {
      throw new ApiError(400, "Uploaded file has no data rows.");
    }

    const [bizCats, cats, tags, users, existingCodes, counterDoc] = await Promise.all([
      BusinessCategory.find({ isDeleted: { $ne: true } }).lean(),
      Category.find({ isDeleted: { $ne: true } }).lean(),
      Tag.find({ isDeleted: { $ne: true } }).lean(),
      User.find({ isDeleted: { $ne: true } }).select("_id fullName").lean(),
      Lead.distinct("code"),
      Counter.findById("lead").lean(),
    ]);

    const bizCatMap = new Map(
      bizCats.map((b) => [String(b.categoryName || "").toLowerCase().trim(), b._id])
    );
    const catMap = new Map(
      cats.map((c) => [String(c.name || "").toLowerCase().trim(), c._id])
    );
    const tagMap = new Map(
      tags.map((t) => [String(t.name || "").toLowerCase().trim(), t._id])
    );
    const userMap = new Map(
      users.map((u) => [String(u.fullName || "").toLowerCase().trim(), u._id])
    );
    const usedCodeSet = new Set(existingCodes.map((c) => String(c).trim()));

    let maxCodeSeq = counterDoc?.seq || 0;
    for (const c of existingCodes) {
      const m = String(c).match(/^JSA-(\d+)$/i);
      if (m) maxCodeSeq = Math.max(maxCodeSeq, Number(m[1]));
    }
    for (const rawRow of rows) {
      const nr = normalizeRow(rawRow);
      const csvCode = pick(nr, "code");
      const m = csvCode.match(/^JSA-(\d+)$/i);
      if (m) maxCodeSeq = Math.max(maxCodeSeq, Number(m[1]));
    }

    let insertedCount = 0;
    let skippedCount = 0;
    const errors = [];
    const docsToInsert = [];

    for (let i = 0; i < rows.length; i++) {
      const nr = normalizeRow(rows[i]);

      const hasAnyValue = Object.values(nr).some(
        (v) => v !== undefined && v !== null && String(v).trim() !== ""
      );
      if (!hasAnyValue) continue;

      try {
        // Required fields in Lead model: if blank in sheet, strictly save "N/A"
        const whatsappNumber =
          pick(nr, "whatsappno", "whatsappnumber", "whatsapp") || "N/A";
        const designation =
          pick(nr, "desgination", "designation") || "N/A";

        // Unique code required by DB unique index
        let code = pick(nr, "code");
        if (!code || usedCodeSet.has(code)) {
          maxCodeSeq += 1;
          code = `JSA-${String(maxCodeSeq).padStart(5, "0")}`;
        }
        usedCodeSet.add(code);

        // Business Category
        let businessCategoryId = null;
        const bcName = pick(nr, "businesscategory");
        if (bcName) {
          const key = bcName.toLowerCase();
          if (bizCatMap.has(key)) {
            businessCategoryId = bizCatMap.get(key);
          } else {
            const createdBc = await BusinessCategory.create({
              categoryName: bcName,
              createdBy: req.user._id,
            });
            bizCatMap.set(key, createdBc._id);
            businessCategoryId = createdBc._id;
          }
        }

        // Category
        let categoryId = null;
        const catName = pick(nr, "category");
        if (catName) {
          const key = catName.toLowerCase();
          if (catMap.has(key)) {
            categoryId = catMap.get(key);
          } else {
            const createdCat = await Category.create({
              name: catName,
              createdBy: req.user._id,
            });
            catMap.set(key, createdCat._id);
            categoryId = createdCat._id;
          }
        }

        // Tags (comma-separated)
        const tagIds = [];
        const rawTags = pick(nr, "tag", "tags");
        if (rawTags) {
          for (const tPart of rawTags.split(",")) {
            const tName = tPart.trim();
            if (!tName) continue;
            const key = tName.toLowerCase();
            if (tagMap.has(key)) {
              tagIds.push(tagMap.get(key));
            } else {
              const createdTag = await Tag.create({
                name: tName,
                createdBy: req.user._id,
              });
              tagMap.set(key, createdTag._id);
              tagIds.push(createdTag._id);
            }
          }
        }

        const dealingName = pick(nr, "dealingperson", "assignedsalesperson").toLowerCase();
        const assignedSalesPerson = dealingName
          ? userMap.get(dealingName) || null
          : null;

        const rawLeadType = pick(nr, "leadtype").toUpperCase();
        const entryDate = parseEntryDate(pick(nr, "dateofentry", "createdat"));

        docsToInsert.push({
          rowNumber: i + 2,
          doc: {
            code,
            designation,
            descriptionOfBusiness: pick(nr, "descriptionofbusiness"),
            businessCategory: businessCategoryId,
            annualTurnover: pick(nr, "annualtrunover", "annualturnover"),
            category: categoryId,
            categories: categoryId ? [categoryId] : [],
            gm: pick(nr, "gm"),
            te: pick(nr, "te"),
            tags: tagIds,
            assignedSalesPerson,
            businessOwnerName: pick(nr, "businessownername"),
            email: pick(nr, "email").toLowerCase(),
            whatsappNumber,
            mobileNumber: pick(nr, "contactno2", "mobilenumber", "phone"),
            companyName: pick(nr, "companyname"),
            bor: pick(nr, "bor"),
            gstNumber: pick(nr, "gstnumber"),
            address: pick(nr, "address"),
            city: pick(nr, "city"),
            state: pick(nr, "state"),
            country: pick(nr, "country"),
            source: pick(nr, "source"),
            leadType: rawLeadType || "LEAD",
            wsCode: pick(nr, "workshopcode", "wscode"),
            payThr: pick(nr, "paythr"),
            createdBy: req.user._id,
            ...(entryDate ? { createdAt: entryDate } : {}),
          },
        });
      } catch (e) {
        skippedCount++;
        errors.push({ row: i + 2, reason: e.message || String(e) });
      }
    }

    const CHUNK_SIZE = 500;
    for (let i = 0; i < docsToInsert.length; i += CHUNK_SIZE) {
      const chunkItems = docsToInsert.slice(i, i + CHUNK_SIZE);
      const chunkDocs = chunkItems.map((item) => item.doc);
      try {
        const inserted = await Lead.insertMany(chunkDocs, { ordered: false });
        insertedCount += inserted.length;
      } catch (err) {
        if (Array.isArray(err.insertedDocs)) {
          insertedCount += err.insertedDocs.length;
        }
        if (Array.isArray(err.writeErrors)) {
          skippedCount += err.writeErrors.length;
          for (const we of err.writeErrors) {
            const actualRow = chunkItems[we.index]?.rowNumber || i + we.index + 2;
            errors.push({
              row: actualRow,
              reason: extractWriteErrorReason(we),
            });
          }
        } else if (err.errors && typeof err.errors === "object") {
          const firstMsg = Object.values(err.errors)[0]?.message || err.message;
          skippedCount += chunkDocs.length;
          errors.push({
            row: chunkItems[0]?.rowNumber || i + 2,
            reason: firstMsg,
          });
        } else {
          skippedCount += chunkDocs.length;
          errors.push({
            row: chunkItems[0]?.rowNumber || i + 2,
            reason: err.message || String(err),
          });
        }
      }
    }

    if (maxCodeSeq > (counterDoc?.seq || 0)) {
      await Counter.findOneAndUpdate(
        { _id: "lead" },
        { $max: { seq: maxCodeSeq } },
        { upsert: true }
      );
    }

    const history = await ImportHistory.create({
      filename: path.basename(file.originalname),
      uploadedBy: req.user._id,
      totalRows: rows.length,
      insertedCount,
      skippedCount,
      failedCount: errors.length,
      errors: errors.slice(0, 100),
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

    return {
      totalRows: rows.length,
      insertedCount,
      skippedCount,
      errors: errors.slice(0, 50),
      importId: history._id,
    };
  } finally {
    fs.unlink(file.path, () => { });
  }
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
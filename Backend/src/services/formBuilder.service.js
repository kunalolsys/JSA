import mongoose from "mongoose";
import FormConfig from "../models/FormConfig.model.js";
import FormSubmission from "../models/FormSubmission.model.js";
import Category from "../models/Category.model.js";
import ApiError from "../utils/ApiError.js";
import { escapeRegex } from "../utils/sanitize.js";
// import { createLead } from "./lead.service.js";

function normalizeSlug(raw) {
  return String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function sanitizeFields(fields = []) {
  if (!Array.isArray(fields)) return [];
  return fields
    .filter((f) => f && (f.label || f.name))
    .map((f, idx) => ({
      name: normalizeSlug(f.name || f.label) || `field_${idx + 1}`,
      label: String(f.label || f.name).trim(),
      type: f.type || "text",
      required: Boolean(f.required),
      options: Array.isArray(f.options)
        ? f.options.map((o) => String(o).trim()).filter(Boolean)
        : [],
      mapToLeadField: String(f.mapToLeadField || "").trim(),
    }));
}

async function resolveCategoryId(rawCategory) {
  if (!rawCategory) return null;
  const id = String(rawCategory).trim();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid category ID");
  }
  const exists = await Category.exists({ _id: id, isDeleted: false });
  if (!exists) {
    throw new ApiError(400, "Category not found");
  }
  return new mongoose.Types.ObjectId(id);
}

export async function createForm(payload, userId) {
  const slug = normalizeSlug(payload.slug || payload.title);
  if (!slug) throw new ApiError(400, "Valid form slug or title is required");

  const existing = await FormConfig.findOne({ slug, isDeleted: false }).lean();
  if (existing) throw new ApiError(409, "Form slug already exists");

  const status = payload.status === "published" ? "published" : "draft";
  const category = await resolveCategoryId(payload.category);

  return FormConfig.create({
    slug,
    title: String(payload.title || "").trim(),
    description: String(payload.description || "").trim(),
    category,
    leadType: payload.leadType || "LEAD",
    status,
    publishedAt: status === "published" ? new Date() : null,
    redirectUrl: String(payload.redirectUrl || "").trim(),
    redirectTarget: ["top", "self", "none"].includes(payload.redirectTarget)
      ? payload.redirectTarget
      : "top",
    allowedOrigins: Array.isArray(payload.allowedOrigins)
      ? payload.allowedOrigins.map((s) => String(s).trim()).filter(Boolean)
      : [],
    fields: sanitizeFields(payload.fields),
    createdBy: userId || null,
    updatedBy: userId || null,
  });
}

export async function listForms({
  search = "",
  status = "",
  category = "",
} = {}) {
  const filter = { isDeleted: false };
  if (status && ["draft", "published"].includes(status)) filter.status = status;
  if (category && mongoose.Types.ObjectId.isValid(category)) {
    filter.category = new mongoose.Types.ObjectId(category);
  }
  if (search.trim()) {
    const re = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ title: re }, { slug: re }];
  }

  return FormConfig.find(filter)
    .populate("category", "name")
    .sort({ updatedAt: -1 })
    .lean();
}

export async function getFormById(id) {
  const doc = await FormConfig.findOne({ _id: id, isDeleted: false })
    .populate("category", "name")
    .lean();
  if (!doc) throw new ApiError(404, "Form not found");
  return doc;
}

export async function updateForm(id, payload, userId) {
  const existing = await FormConfig.findOne({ _id: id, isDeleted: false });
  if (!existing) throw new ApiError(404, "Form not found");

  if (payload.slug) {
    const nextSlug = normalizeSlug(payload.slug);
    if (!nextSlug) throw new ApiError(400, "Invalid slug");
    const clash = await FormConfig.findOne({
      _id: { $ne: id },
      slug: nextSlug,
      isDeleted: false,
    }).lean();
    if (clash) throw new ApiError(409, "Another form already uses this slug");
    existing.slug = nextSlug;
  }

  if (payload.title !== undefined)
    existing.title = String(payload.title).trim();
  if (payload.description !== undefined)
    existing.description = String(payload.description).trim();
  if (payload.category !== undefined)
    existing.category = await resolveCategoryId(payload.category);
  if (payload.leadType !== undefined) existing.leadType = payload.leadType;
  if (payload.redirectUrl !== undefined)
    existing.redirectUrl = String(payload.redirectUrl).trim();
  if (
    payload.redirectTarget !== undefined &&
    ["top", "self", "none"].includes(payload.redirectTarget)
  ) {
    existing.redirectTarget = payload.redirectTarget;
  }
  if (Array.isArray(payload.allowedOrigins)) {
    existing.allowedOrigins = payload.allowedOrigins
      .map((s) => String(s).trim())
      .filter(Boolean);
  }
  if (Array.isArray(payload.fields)) {
    existing.fields = sanitizeFields(payload.fields);
  }

  if (payload.status && ["draft", "published"].includes(payload.status)) {
    existing.status = payload.status;
    if (payload.status === "published" && !existing.publishedAt) {
      existing.publishedAt = new Date();
    }
  }

  existing.updatedBy = userId || null;
  await existing.save();
  return existing.toObject();
}

export async function setFormStatus(id, status, userId) {
  if (!["draft", "published"].includes(status)) {
    throw new ApiError(400, "Status must be draft or published");
  }

  const update = {
    status,
    updatedBy: userId || null,
    ...(status === "published" ? { publishedAt: new Date() } : {}),
  };

  const doc = await FormConfig.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: update },
    { new: true },
  )
    .populate("category", "name")
    .lean();

  if (!doc) throw new ApiError(404, "Form not found");
  return doc;
}

export async function softDeleteForm(id, userId) {
  const doc = await FormConfig.findOneAndUpdate(
    { _id: id, isDeleted: false },
    {
      $set: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: userId || null,
        status: "draft",
      },
    },
    { new: true },
  ).lean();

  if (!doc) throw new ApiError(404, "Form not found");
  return doc;
}

export async function getPublicPublishedForm(slug) {
  const form = await FormConfig.findOne({
    slug: normalizeSlug(slug),
    status: "published",
    isDeleted: false,
  })
    .populate("category", "name")
    .lean();

  if (!form) throw new ApiError(404, "Published form not found");
  return {
    slug: form.slug,
    title: form.title,
    description: form.description,
    category: form.category,
    redirectUrl: form.redirectUrl,
    redirectTarget: form.redirectTarget,
    fields: form.fields,
  };
}

export async function submitPublicForm(slug, body = {}, req = {}) {
  const form = await FormConfig.findOne({
    slug: normalizeSlug(slug),
    status: "published",
    isDeleted: false,
  })
    .populate("category", "name")
    .lean();

  if (!form) throw new ApiError(404, "Published form not found");

  const values =
    body.values && typeof body.values === "object" ? body.values : {};
  const parentUrl = String(body.parentUrl || "");
  const origin = String(req.headers?.origin || "");

  for (const field of form.fields || []) {
    if (field.required) {
      const v = values[field.name];
      if (v === undefined || v === null || String(v).trim() === "") {
        throw new ApiError(400, `${field.label} is required`);
      }
    }
  }

  const categoryName = String(form.category?.name || "");

  // Lead generation temporarily disabled; saving FormSubmission only.
  // const shouldCreateLead =
  //   ["LEAD", "DEMO_BOOKING"].includes(
  //     String(form.leadType || "").toUpperCase(),
  //   ) || Boolean(form.category);
  //
  // let createdLead = null;
  // if (shouldCreateLead) {
  //   const mapped = {};
  //   for (const f of form.fields || []) {
  //     if (f.mapToLeadField && values[f.name] !== undefined) {
  //       mapped[f.mapToLeadField] = values[f.name];
  //     }
  //   }
  //
  //   createdLead = await createLead(
  //     {
  //       source: `EMBED_FORM:${form.slug}`,
  //       leadType: form.leadType || "LEAD",
  //       businessOwnerName:
  //         mapped.businessOwnerName ||
  //         values.businessOwnerName ||
  //         values.name ||
  //         "",
  //       email: mapped.email || values.email || "",
  //       whatsappNumber:
  //         mapped.whatsappNumber ||
  //         values.whatsappNumber ||
  //         values.phone ||
  //         "N/A",
  //       mobileNumber:
  //         mapped.mobileNumber || values.mobileNumber || values.phone || "",
  //       companyName:
  //         mapped.companyName || values.companyName || values.company || "",
  //       descriptionOfBusiness:
  //         mapped.descriptionOfBusiness ||
  //         values.descriptionOfBusiness ||
  //         values.message ||
  //         "",
  //       ...mapped,
  //     },
  //     req,
  //   );
  // }

  const submission = await FormSubmission.create({
    formId: form._id,
    slug: form.slug,
    formCategory: categoryName,
    values,
    parentUrl,
    origin,
    createdLeadId: null,
  });

  let finalRedirectUrl = "";
  if (form.redirectTarget !== "none" && form.redirectUrl) {
    try {
      finalRedirectUrl = parentUrl
        ? new URL(form.redirectUrl, parentUrl).toString()
        : form.redirectUrl;
    } catch {
      finalRedirectUrl = form.redirectUrl;
    }
  }

  return {
    submissionId: submission._id,
    leadId: null,
    category: form.category,
    redirectTarget: form.redirectTarget,
    redirectUrl: finalRedirectUrl,
  };
}
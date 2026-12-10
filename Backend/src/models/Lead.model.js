import mongoose from "mongoose";
import { auditFields, schemaOptions } from "./_base.js";

const schema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, immutable: true },
    source: { type: String, trim: true, default: "" },
    leadType: { type: String, trim: true, default: "LEAD" },
    businessOwnerName: { type: String, trim: true, default: "" },
    email: { type: String, lowercase: true, trim: true, default: "" },
    whatsappNumber: { type: String, required: true, trim: true, default: "N/A" },
    mobileNumber: { type: String, trim: true, default: "" },
    companyName: { type: String, trim: true, default: "" },
    designation: { type: String, required: true, trim: true, default: "N/A" },
    descriptionOfBusiness: { type: String, default: "" },
    businessCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BusinessCategory",
      default: null,
    },
    annualTurnover: { type: String, default: "" },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    categories: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
    tags: [{ type: mongoose.Schema.Types.ObjectId, ref: "Tag" }],
    gm: String,
    te: String,
    bor: String,
    gstNumber: String,
    address: String,
    city: String,
    state: String,
    country: String,
    wsCode: String,
    payThr: String,
    workshop: String,
    leadStage: String,
    assignedSalesPerson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    paymentStatus: {
      type: String,
      enum: ["Paid", "Due", "Partial", "NA"],
      default: "NA",
    },
    dueAmount: { type: Number, min: 0, default: 0 },
    ...auditFields,
  },
  schemaOptions,
);

schema.index({ isDeleted: 1, createdAt: -1 });
schema.index({ assignedSalesPerson: 1, isDeleted: 1, createdAt: -1 });
schema.index({ paymentStatus: 1, dueAmount: 1, isDeleted: 1 });
schema.index({ whatsappNumber: 1 });
schema.index({ companyName: 1, isDeleted: 1 });
schema.index({ source: 1, leadType: 1, createdAt: -1 });
schema.index({ tags: 1 });
schema.index({ categories: 1 });

export default mongoose.model("Lead", schema);
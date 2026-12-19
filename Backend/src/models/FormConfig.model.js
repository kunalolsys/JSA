import mongoose from "mongoose";

const FieldSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["text", "email", "phone", "textarea", "select", "checkbox"],
      default: "text",
    },
    required: { type: Boolean, default: false },
    options: { type: [String], default: [] },
    mapToLeadField: { type: String, default: "" },
  },
  { _id: false },
);

const FormConfigSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    category: {
      type: String,
      enum: ["LEAD", "DEMO_BOOKING", "SUPPORT", "CAREER", "GENERAL"],
      default: "LEAD",
    },
    leadType: { type: String, default: "LEAD" },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      index: true,
    },
    publishedAt: { type: Date, default: null },
    redirectUrl: { type: String, default: "" },
    redirectTarget: {
      type: String,
      enum: ["top", "self", "none"],
      default: "top",
    },
    allowedOrigins: { type: [String], default: [] },
    fields: { type: [FieldSchema], default: [] },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

export default mongoose.model("FormConfig", FormConfigSchema);

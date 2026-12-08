import mongoose from "mongoose";
import { auditFields, schemaOptions } from "./_base.js";
const schema = new mongoose.Schema(
  { name: { type: String, required: true, trim: true }, ...auditFields },
  schemaOptions,
);
schema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
schema.index({ isDeleted: 1, name: 1 });
export default mongoose.model("Category", schema);

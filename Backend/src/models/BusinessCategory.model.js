import mongoose from "mongoose";
import { auditFields, schemaOptions } from "./_base.js";
const schema = new mongoose.Schema(
  {
    categoryName: { type: String, required: true, trim: true },
    ...auditFields,
  },
  schemaOptions,
);
schema.index(
  { categoryName: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
schema.index({ isDeleted: 1, categoryName: 1 });
export default mongoose.model("BusinessCategory", schema);

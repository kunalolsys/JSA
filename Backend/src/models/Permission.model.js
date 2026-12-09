import mongoose from "mongoose";
import { auditFields, schemaOptions } from "./_base.js";
import { MODULE_MATRIX, ALLOWED_ACTIONS } from "../constants/permissions.js";

const VALID_MODULES = MODULE_MATRIX.map((m) => m.key);
const VALID_ACTIONS = ALLOWED_ACTIONS.map((a) => a.key);

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, lowercase: true },
    module: {
      type: String,
      required: true,
      enum: VALID_MODULES,
      index: true,
    },
    action: {
      type: String,
      required: true,
      enum: VALID_ACTIONS,
    },
    description: { type: String, default: "" },
    ...auditFields,
  },
  schemaOptions,
);

schema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
schema.index(
  { module: 1, action: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);

schema.pre("validate", function (next) {
  if (this.module && this.action) {
    const act = this.action === "edit" ? "update" : this.action;
    this.action = act;
    this.name = `${this.module}-${act}`;
  }
  next();
});

export default mongoose.model("Permission", schema);

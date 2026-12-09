import mongoose from "mongoose";
import { auditFields, schemaOptions } from "./_base.js";

const schema = new mongoose.Schema(
  {
    role: { type: mongoose.Schema.Types.ObjectId, ref: "Role", required: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phoneNumber: { type: String, default: null, trim: true },
    password: { type: String, required: true, select: false },
    sources: [{ type: String, trim: true }],
    // User-wise granular permission overrides on top of Role permissions
    grantedPermissions: [{ type: String, trim: true }],
    revokedPermissions: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
    emailVerifiedAt: { type: Date, default: null },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
    ...auditFields,
  },
  schemaOptions,
);

schema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
schema.index({ role: 1, isDeleted: 1, isActive: 1 });

export default mongoose.model("User", schema);

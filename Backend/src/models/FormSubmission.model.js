import mongoose from "mongoose";

const FormSubmissionSchema = new mongoose.Schema(
  {
    formId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FormConfig",
      required: true,
      index: true,
    },
    slug: { type: String, required: true, index: true },
    formCategory: { type: String, required: true },
    values: { type: mongoose.Schema.Types.Mixed, default: {} },
    parentUrl: { type: String, default: "" },
    origin: { type: String, default: "" },
    createdLeadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
    },
  },
  { timestamps: true },
);

export default mongoose.model("FormSubmission", FormSubmissionSchema);

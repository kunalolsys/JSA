import Counter from "../models/Counter.model.js";
export async function nextLeadCode(session) {
  const opts = { upsert: true, new: true, setDefaultsOnInsert: true };
  if (session) opts.session = session;
  const counter = await Counter.findOneAndUpdate(
    { _id: "lead" },
    { $inc: { seq: 1 } },
    opts,
  );
  return `JSA-${String(counter.seq).padStart(5, "0")}`;
}
export async function previewLeadCode() {
  const counter = await Counter.findById("lead").lean();
  return `JSA-${String((counter?.seq || 0) + 1).padStart(5, "0")}`;
}

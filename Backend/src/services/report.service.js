import Lead from "../models/Lead.model.js";
import xlsx from "xlsx";
import { getPagination, getMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/sanitize.js";
export function buildLeadFilter(q = {}) {
  const f = { isDeleted: false };
  const exact = [
    "code",
    "leadType",
    "workshop",
    "leadStage",
    "assignedSalesPerson",
    "source",
    "city",
    "state",
    "country",
    "designation",
    "annualTurnover",
    "gm",
    "te",
    "wsCode",
    "payThr",
    "businessCategory",
  ];
  for (const key of exact)
    if (q[key] !== undefined && q[key] !== "") f[key] = q[key];
  if (q.type) f.leadType = q.type;
  if (q.dataSource) f.source = q.dataSource;
  if (q.salesPerson) f.assignedSalesPerson = q.salesPerson;
  if (q.keyword) {
    const re = new RegExp(escapeRegex(q.keyword), "i");
    f.$or = [
      "businessOwnerName",
      "email",
      "whatsappNumber",
      "mobileNumber",
    ].map((k) => ({ [k]: re }));
  }
  if (q.tags?.length) f.tags = { $in: q.tags };
  if (q.categories?.length) f.categories = { $in: q.categories };
  if (q.fromDate || q.toDate) {
    f.createdAt = {};
    if (q.fromDate) f.createdAt.$gte = new Date(q.fromDate);
    if (q.toDate) {
      const d = new Date(q.toDate);
      d.setHours(23, 59, 59, 999);
      f.createdAt.$lte = d;
    }
  }
  return f;
}
export async function filterReport(q = {}) {
  const { page, limit, skip } = getPagination({
    page: q.page,
    limit: q.limit || q.showRow,
  });
  const filter = buildLeadFilter(q);
  const [data, total] = await Promise.all([
    Lead.find(filter)
      .populate("assignedSalesPerson", "fullName")
      .populate("tags", "name")
      .populate("categories", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Lead.countDocuments(filter),
  ]);
  return { data, meta: getMeta(page, limit, total) };
}
export async function duePayments(q = {}) {
  const { page, limit, skip } = getPagination(q);
  const filter = {
    isDeleted: false,
    $or: [{ paymentStatus: "Due" }, { dueAmount: { $gt: 0 } }],
  };
  const [data, total] = await Promise.all([
    Lead.find(filter)
      .select(
        "code businessOwnerName companyName whatsappNumber paymentStatus dueAmount assignedSalesPerson createdAt",
      )
      .populate("assignedSalesPerson", "fullName")
      .sort({ dueAmount: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Lead.countDocuments(filter),
  ]);
  return { data, meta: getMeta(page, limit, total) };
}
export function exportWorkbook(rows) {
  const wb = xlsx.utils.book_new();
  const ws = xlsx.utils.json_to_sheet(rows);
  xlsx.utils.book_append_sheet(wb, ws, "Leads");
  return xlsx.write(wb, { type: "buffer", bookType: "xlsx" });
}

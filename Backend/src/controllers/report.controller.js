import * as svc from "../services/report.service.js";
import { success } from "../utils/ApiResponse.js";
import { writeAudit } from "../utils/auditLogger.js";
export const filter = async (req, res) => {
  const r = await svc.filterReport(req.body);
  return success(res, "Report fetched", r.data, 200, r.meta);
};
export const exportFile = async (req, res) => {
  const r = await svc.filterReport({ ...req.body, page: 1, limit: 10000 });
  const buffer = svc.exportWorkbook(r.data);
  await writeAudit({
    req,
    module: "reports",
    entityType: "Lead",
    action: "EXPORT",
    description: `Exported ${r.data.length} leads`,
  });
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=jsa-leads-report.xlsx",
  );
  return res.send(buffer);
};
export const due = async (req, res) => {
  const r = await svc.duePayments(req.query);
  return success(res, "Due payments fetched", r.data, 200, r.meta);
};

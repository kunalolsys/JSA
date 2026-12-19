import * as svc from "../services/lead.service.js";
import { success } from "../utils/ApiResponse.js";

export const nextCode = async (req, res) =>
  success(res, "Next lead code preview", { code: await svc.previewLeadCode() });

export const create = async (req, res) =>
  success(res, "Lead created", await svc.createLead(req.body, req), 201);

export const list = async (req, res) => {
  const r = await svc.listLeads(req.query);
  return success(res, "Leads fetched", r.data, 200, r.meta);
};

export const update = async (req, res) =>
  success(
    res,
    "Lead updated",
    await svc.updateLead(req.params.id, req.body, req),
  );

export const remove = async (req, res) =>
  success(res, "Lead soft deleted", await svc.deleteLead(req.params.id, req));

export const importFile = async (req, res) =>
  success(res, "Import processed", await svc.importLeads(req.file, req), 200);

export const template = async (_req, res) => {
  const headers = [
    "Code",
    "Date of Entry",
    "Source",
    "Lead Type",
    "Business Owner Name",
    "Email",
    "Whatsapp No",
    "Contact No2",
    "Company Name",
    "Designation",
    "Description of Business",
    "Business Category",
    "Annual Turnover",
    "Category",
    "Tag",
    "GM",
    "TE",
    "BOR",
    "GST Number",
    "Address",
    "City",
    "State",
    "Country",
    "WorkShop Code",
    "Pay Thr",
    "Workshop",
    "Lead Stage",
    "Dealing Person",
    "Payment Status",
    "Due Amount",
  ];

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=jsa-leads-template.csv",
  );
  return res.send(`${headers.join(",")}\n`);
};

export const restore = async (req, res) =>
  success(res, "Lead restored", await svc.restoreLead(req.params.id, req));

export const ingestWebhook = async (req, res) => {
  const b = req.body || {};

  const normalizedData = {
    source: b.source || "WEBHOOK",
    leadType: String(b.leadType || b.lead_type || "LEAD").toUpperCase(),
    businessOwnerName: b.businessOwnerName || b.name || b.fullName || "",
    email: b.email || "",
    whatsappNumber: b.whatsappNumber || b.whatsapp || b.phone || "N/A",
    mobileNumber: b.mobileNumber || b.mobile || b.contactNo2 || "",
    companyName: b.companyName || b.company || "",
    designation: b.designation || "N/A",
    descriptionOfBusiness:
      b.descriptionOfBusiness || b.message || b.notes || "",
    annualTurnover: b.annualTurnover || "",
    gstNumber: b.gstNumber || "",
    address: b.address || "",
    city: b.city || "",
    state: b.state || "",
    country: b.country || "India",
    leadStage: b.leadStage || "NEW",
  };

  const lead = await svc.createLead(normalizedData, req);
  return success(res, "Lead received and created", lead, 201);
};
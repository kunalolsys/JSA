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
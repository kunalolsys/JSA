import * as svc from "../services/formBuilder.service.js";
import { success } from "../utils/ApiResponse.js";

export const create = async (req, res) => {
  const doc = await svc.createForm(req.body, req.user?._id);
  return success(res, "Form created", doc, 201);
};

export const list = async (req, res) => {
  const list = await svc.listForms(req.query);
  return success(res, "Forms fetched", list);
};

export const getOne = async (req, res) => {
  const doc = await svc.getFormById(req.params.id);
  return success(res, "Form fetched", doc);
};

export const update = async (req, res) => {
  const doc = await svc.updateForm(req.params.id, req.body, req.user?._id);
  return success(res, "Form updated", doc);
};

export const publish = async (req, res) => {
  const doc = await svc.setFormStatus(
    req.params.id,
    "published",
    req.user?._id,
  );
  return success(res, "Form published", doc);
};

export const unpublish = async (req, res) => {
  const doc = await svc.setFormStatus(req.params.id, "draft", req.user?._id);
  return success(res, "Form moved to draft", doc);
};

export const remove = async (req, res) => {
  const doc = await svc.softDeleteForm(req.params.id, req.user?._id);
  return success(res, "Form soft deleted", doc);
};

export const publicGet = async (req, res) => {
  const doc = await svc.getPublicPublishedForm(req.params.slug);
  return success(res, "Public form fetched", doc);
};

export const publicSubmit = async (req, res) => {
  const result = await svc.submitPublicForm(req.params.slug, req.body, req);
  return success(res, "Form submitted", result, 201);
};

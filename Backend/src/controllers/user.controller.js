import * as svc from "../services/user.service.js";
import { success } from "../utils/ApiResponse.js";
export const create = async (req, res) =>
  success(res, "Sales agent created", await svc.createUser(req.body, req), 201);
export const list = async (req, res) => {
  const r = await svc.listUsers(req.query);
  return success(res, "Sales agents fetched", r.data, 200, r.meta);
};
export const get = async (req, res) =>
  success(res, "Sales agent fetched", await svc.getUser(req.params.id));
export const update = async (req, res) =>
  success(
    res,
    "Sales agent updated",
    await svc.updateUser(req.params.id, req.body, req),
  );
export const remove = async (req, res) =>
  success(
    res,
    "Sales agent soft deleted",
    await svc.deleteUser(req.params.id, req),
  );
export const restore = async (req, res) =>
  success(
    res,
    "Sales agent restored",
    await svc.restoreUser(req.params.id, req),
  );

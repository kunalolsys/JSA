import { Router } from "express";
import * as c from "../controllers/formBuilder.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { checkOriginDns } from "../utils/domainCheck.js";
export async function checkAllowedOrigins(req, res) {
  const list = Array.isArray(req.body?.origins) ? req.body.origins : [];
  const results = await Promise.all(
    list.slice(0, 20).map((o) => checkOriginDns(o)),
  );
  return res.json({ success: true, data: results });
}
const r = Router();
r.post("/check-origins", asyncHandler(checkAllowedOrigins));
r.get("/", asyncHandler(c.list));
r.post("/", asyncHandler(c.create));
r.get("/:id", asyncHandler(c.getOne));
r.put("/:id", asyncHandler(c.update));
r.patch("/:id/publish", asyncHandler(c.publish));
r.patch("/:id/draft", asyncHandler(c.unpublish));
r.delete("/:id", asyncHandler(c.remove));

export default r;

import { Router } from "express";
import * as c from "../controllers/formBuilder.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const r = Router();

r.get("/", asyncHandler(c.list));
r.post("/", asyncHandler(c.create));
r.get("/:id", asyncHandler(c.getOne));
r.put("/:id", asyncHandler(c.update));
r.patch("/:id/publish", asyncHandler(c.publish));
r.patch("/:id/draft", asyncHandler(c.unpublish));
r.delete("/:id", asyncHandler(c.remove));

export default r;
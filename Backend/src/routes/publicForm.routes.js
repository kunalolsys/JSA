import { Router } from "express";
import * as c from "../controllers/formBuilder.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const r = Router();

r.get("/forms/:slug", asyncHandler(c.publicGet));
r.post("/forms/:slug/submit", asyncHandler(c.publicSubmit));

export default r;

import Model from "../models/BusinessCategory.model.js";
import { masterService } from "./master.service.js";
export default masterService(Model, "categoryName", "BusinessCategory");

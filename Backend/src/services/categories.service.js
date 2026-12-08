import Model from "../models/Category.model.js";
import { masterService } from "./master.service.js";
export default masterService(Model, "name", "Category");

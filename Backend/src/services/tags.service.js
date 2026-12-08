import Model from "../models/Tag.model.js";
import { masterService } from "./master.service.js";
export default masterService(Model, "name", "Tag");

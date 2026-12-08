import Model from "../models/Role.model.js";
import { masterService } from "./master.service.js";
export default masterService(Model, "name", "Role");

import ApiError from "../utils/ApiError.js";
import { normalizePermissionInput } from "../constants/permissions.js";

export const checkPermission = (permission) => {
  // Validates permission against canonical registry at startup so typos fail fast
  const canonical = normalizePermissionInput(permission).name;

  return (req, res, next) => {
    const role = req.user?.role;
    if (!role) return next(new ApiError(403, "Role not assigned"));
    const perms = req.user?.effectivePermissions || [];
    if (perms.includes("*") || perms.includes(canonical)) return next();
    return next(new ApiError(403, `Missing permission: ${canonical}`));
  };
};

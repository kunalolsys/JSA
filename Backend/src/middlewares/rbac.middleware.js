import ApiError from "../utils/ApiError.js";

export const checkPermission = (permission) => (req, res, next) => {
  const role = req.user?.role;
  if (!role) return next(new ApiError(403, "Role not assigned"));
  const perms = req.user?.effectivePermissions || [];
  if (perms.includes("*") || perms.includes(permission)) return next();
  return next(new ApiError(403, `Missing permission: ${permission}`));
};

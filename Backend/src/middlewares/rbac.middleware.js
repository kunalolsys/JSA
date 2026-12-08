import ApiError from "../utils/ApiError.js";
export const checkPermission = (permission) => (req, res, next) => {
  const role = req.user?.role;
  if (!role) return next(new ApiError(403, "Role not assigned"));
  if (role.name.toLowerCase() === "super admin") return next();
  const granted = (role.permissions || []).some((p) => p.name === permission);
  if (!granted)
    return next(new ApiError(403, `Missing permission: ${permission}`));
  next();
};

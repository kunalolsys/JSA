import { verifyAccessToken } from "../utils/jwt.js";
import User from "../models/User.model.js";
import ApiError from "../utils/ApiError.js";

export function resolveEffectivePermissions(user) {
  if (!user || !user.role) return [];
  const roleName = String(user.role.name || "").toLowerCase();
  if (roleName === "super admin" || roleName === "superadmin") {
    return ["*"];
  }

  const granted = Array.isArray(user.grantedPermissions)
    ? user.grantedPermissions.filter(Boolean)
    : [];
  const revoked = Array.isArray(user.revokedPermissions)
    ? user.revokedPermissions.filter(Boolean)
    : [];

  // Agar user-wise permissions assign ki gayi hain, toh SIRF wahi chalengi (Role override)
  if (granted.length > 0 || revoked.length > 0) {
    const revokedSet = new Set(revoked);
    return Array.from(new Set(granted.filter((p) => !revokedSet.has(p))));
  }

  // Warna default Role ki permissions inherit hongi
  const rolePerms = (user.role.permissions || []).map((p) =>
    typeof p === "object" ? p.name : String(p),
  );
  return Array.from(new Set(rolePerms));
}

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ")
      ? header.slice(7)
      : req.cookies?.accessToken;
    if (!token) throw new ApiError(401, "Authentication required");

    const payload = verifyAccessToken(token);
    const user = await User.findOne({
      _id: payload.sub,
      isDeleted: false,
      isActive: true,
    })
      .select("+password")
      .populate({
        path: "role",
        match: { isDeleted: false },
        populate: { path: "permissions", match: { isDeleted: false } },
      });

    if (!user || !user.role)
      throw new ApiError(401, "User account is unavailable");

    user.password = undefined;
    user.effectivePermissions = resolveEffectivePermissions(user);
    req.user = user;
    next();
  } catch (err) {
    next(
      err instanceof ApiError
        ? err
        : new ApiError(401, "Invalid or expired access token"),
    );
  }
}

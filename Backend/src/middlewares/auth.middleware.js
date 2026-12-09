import { verifyAccessToken } from "../utils/jwt.js";
import User from "../models/User.model.js";
import ApiError from "../utils/ApiError.js";
import {
  MODULE_BY_KEY,
  VALID_ACTION_KEYS,
  ACTION_ALIASES,
} from "../constants/permissions.js";

function toCanonicalSafe(permStr) {
  const s = String(permStr || "").trim().toLowerCase();
  if (!s || s === "*" || s === "__CUSTOM_EMPTY__") return s;
  const lastDash = s.lastIndexOf("-");
  if (lastDash === -1) return s;
  const mod = s.slice(0, lastDash);
  const act = ACTION_ALIASES[s.slice(lastDash + 1)] || s.slice(lastDash + 1);
  if (!MODULE_BY_KEY.has(mod) || !VALID_ACTION_KEYS.has(act)) return null;
  return `${mod}-${act}`;
}

export function resolveEffectivePermissions(user) {
  if (!user || !user.role) return [];
  const roleName = String(user.role.name || "").toLowerCase();
  if (roleName === "super admin" || roleName === "superadmin") {
    return ["*"];
  }

  const granted = Array.isArray(user.grantedPermissions)
    ? user.grantedPermissions.map(toCanonicalSafe).filter(Boolean)
    : [];
  const revoked = Array.isArray(user.revokedPermissions)
    ? user.revokedPermissions.map(toCanonicalSafe).filter(Boolean)
    : [];

  if (granted.length > 0 || revoked.length > 0) {
    const revokedSet = new Set(revoked);
    return Array.from(
      new Set(
        granted.filter((p) => p !== "__CUSTOM_EMPTY__" && !revokedSet.has(p))
      )
    );
  }

  const rolePerms = (user.role.permissions || [])
    .map((p) => toCanonicalSafe(typeof p === "object" ? p.name : String(p)))
    .filter(Boolean);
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

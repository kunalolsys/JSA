import crypto from "node:crypto";
import User from "../models/User.model.js";
import Session from "../models/Session.model.js";
import PasswordReset from "../models/PasswordReset.model.js";
import {
  comparePassword,
  hashPassword,
  randomToken,
  hashToken,
} from "../utils/password.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";
import { env } from "../config/env.js";
import { resolveEffectivePermissions } from "../middlewares/auth.middleware.js";
import ApiError from "../utils/ApiError.js";
import { writeAudit } from "../utils/auditLogger.js";
import { sendEmail } from "../utils/email.service.js";
import Role from "../models/Role.model.js"; // file ke top par import karein

const safeUser = (u) => ({
  id: u._id,
  _id: u._id,
  fullName: u.fullName,
  email: u.email,
  phoneNumber: u.phoneNumber,
  role: u.role,
  sources: u.sources,
  grantedPermissions: u.grantedPermissions || [],
  revokedPermissions: u.revokedPermissions || [],
  effectivePermissions: resolveEffectivePermissions(u),
});

export async function register({ fullName, email, phoneNumber, password }) {
  const existing = await User.findOne({
    email: email.toLowerCase(),
    isDeleted: false,
  });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  // Default role assign karein (Sales Person ya koi bhi active role)
  const defaultRole =
    (await Role.findOne({ name: "Sales Person", isDeleted: false })) ||
    (await Role.findOne({ isDeleted: false }));

  if (!defaultRole) {
    throw new ApiError(500, "Default role not found. Please seed roles first.");
  }

  const user = await User.create({
    role: defaultRole._id,
    fullName,
    email: email.toLowerCase(),
    phoneNumber: phoneNumber || null,
    password: await hashPassword(password),
    sources: ["Lead"],
    isActive: true,
  });

  return safeUser(user);
}
export async function login({ email, password, req }) {
  const user = await User.findOne({
    email: email.toLowerCase(),
    isDeleted: false,
  })
    .select("+password")
    .populate({ path: "role", populate: { path: "permissions" } });
  if (
    !user ||
    !user.isActive ||
    (user.lockUntil && user.lockUntil > new Date()) ||
    !(await comparePassword(password, user.password))
  ) {
    if (user) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5)
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();
    }
    throw new ApiError(401, "Invalid email or password");
  }
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();
  const session = await Session.create({
    user: user._id,
    refreshTokenHash: "pending",
    expiresAt: new Date(Date.now() + env.JWT_REFRESH_DAYS * 86400000),
    ipAddress: req.ip,
    userAgent: req.get("user-agent"),
  });
  const refreshToken = signRefreshToken(user, session._id.toString());
  session.refreshTokenHash = hashToken(refreshToken);
  await session.save();
  await writeAudit({
    req,
    module: "auth",
    entityType: "User",
    entityId: user._id,
    action: "LOGIN",
    description: "User logged in",
  });
  return {
    accessToken: signAccessToken(user),
    refreshToken,
    user: safeUser(user),
  };
}
export async function refresh({ token }) {
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new ApiError(401, "Invalid refresh token");
  }
  const session = await Session.findOne({
    _id: payload.sid,
    user: payload.sub,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!session || session.refreshTokenHash !== hashToken(token))
    throw new ApiError(401, "Refresh session is invalid or revoked");
  const user = await User.findOne({
    _id: payload.sub,
    isActive: true,
    isDeleted: false,
  }).populate("role");
  if (!user) throw new ApiError(401, "User unavailable");
  const nextToken = signRefreshToken(user, session._id.toString());
  session.refreshTokenHash = hashToken(nextToken);
  await session.save();
  return { accessToken: signAccessToken(user), refreshToken: nextToken };
}
export async function logout(token) {
  if (!token) return;
  try {
    const p = verifyRefreshToken(token);
    await Session.updateOne(
      { _id: p.sid, user: p.sub },
      { $set: { revokedAt: new Date() } },
    );
  } catch {}
}
export async function forgotPassword(email) {
  const user = await User.findOne({
    email: email.toLowerCase(),
    isDeleted: false,
    isActive: true,
  });
  if (!user) return;
  const token = randomToken();
  await PasswordReset.deleteMany({ user: user._id, usedAt: null });
  await PasswordReset.create({
    user: user._id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
  });
  await sendEmail({
    to: user.email,
    subject: "JSA CRM password reset",
    text: `Use this reset token: ${token}. It expires in 15 minutes.`,
    html: `<p>Your password reset token is <b>${token}</b>. It expires in 15 minutes.</p>`,
  });
}
export async function resetPassword({ token, password, req }) {
  const record = await PasswordReset.findOne({
    tokenHash: hashToken(token),
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!record) throw new ApiError(400, "Reset token is invalid or expired");
  const user = await User.findById(record.user);
  if (!user || user.isDeleted) throw new ApiError(400, "Account unavailable");
  user.password = await hashPassword(password);
  user.passwordChangedAt = new Date();
  await user.save();
  record.usedAt = new Date();
  await record.save();
  await Session.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  await writeAudit({
    req,
    module: "auth",
    entityType: "User",
    entityId: user._id,
    action: "PASSWORD_RESET",
    description: "Password reset completed",
  });
}
export async function changePassword({ userId, currentPassword, password }) {
  const user = await User.findById(userId).select("+password");
  if (!user || !(await comparePassword(currentPassword, user.password)))
    throw new ApiError(400, "Current password is incorrect");
  user.password = await hashPassword(password);
  user.passwordChangedAt = new Date();
  await user.save();
  await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}
export { safeUser };

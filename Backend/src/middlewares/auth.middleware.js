import { verifyAccessToken } from "../utils/jwt.js";
import User from "../models/User.model.js";
import Role from "../models/Role.model.js";
import ApiError from "../utils/ApiError.js";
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

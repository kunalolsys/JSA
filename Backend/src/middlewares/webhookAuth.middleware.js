import ApiError from "../utils/ApiError.js";

export function verifyWebhookSecret(req, _res, next) {
    const incomingKey =
        req.header("x-webhook-secret") || req.header("x-api-key") || "";
    const expectedKey = process.env.LEAD_WEBHOOK_SECRET;

    if (!expectedKey || incomingKey !== expectedKey) {
        return next(new ApiError(401, "Invalid or missing webhook secret"));
    }
    return next();
}
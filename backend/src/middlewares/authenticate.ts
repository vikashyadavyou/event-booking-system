import type { RequestHandler } from "express";
import { ApiError } from "../utils/ApiError";
import { verifyAccessToken } from "../utils/jwt";

export const authenticate: RequestHandler = (req, _res, next) => {
  const authorization = req.header("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return next(new ApiError(401, "Authentication is required", "UNAUTHORIZED"));
  }

  try {
    const payload = verifyAccessToken(match[1]);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (error) {
    return next(error);
  }
};

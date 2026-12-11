import type { RequestHandler } from "express";
import type { AuthRole } from "../utils/jwt";
import { ApiError } from "../utils/ApiError";

export const authorize = (...allowedRoles: AuthRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication is required", "UNAUTHORIZED"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, "You do not have permission to perform this action", "FORBIDDEN"));
    }
    return next();
  };

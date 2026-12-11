import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { ApiError } from "../utils/ApiError";

const validationError = (issues: { path: PropertyKey[]; message: string }[]) =>
  new ApiError(422, "Request validation failed", "VALIDATION_ERROR", issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message
  })));

export const validateBody = (schema: ZodType): RequestHandler => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return next(validationError(result.error.issues));
  }
  req.body = result.data;
  return next();
};

export const validateParams = (schema: ZodType): RequestHandler => (req, _res, next) => {
  const result = schema.safeParse(req.params);
  if (!result.success) {
    return next(validationError(result.error.issues));
  }
  _res.locals.validatedParams = result.data;
  return next();
};

export const validateQuery = (schema: ZodType): RequestHandler => (req, res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) {
    return next(validationError(result.error.issues));
  }
  res.locals.validatedQuery = result.data;
  return next();
};

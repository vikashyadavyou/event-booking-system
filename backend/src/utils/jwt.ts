import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { ApiError } from "./ApiError";

export type AuthRole = "USER" | "ADMIN";

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  role: AuthRole;
}

export const signAccessToken = (userId: string, role: AuthRole): string =>
  jwt.sign({ role }, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"]
  });

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      (payload.role !== "USER" && payload.role !== "ADMIN")
    ) {
      throw new ApiError(401, "Invalid authentication token", "UNAUTHORIZED");
    }

    return payload as AccessTokenPayload;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(401, "Invalid or expired authentication token", "UNAUTHORIZED");
  }
};

import type { AuthRole } from "../utils/jwt";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: AuthRole;
      };
    }
  }
}

export {};

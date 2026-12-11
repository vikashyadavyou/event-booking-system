import { Prisma } from "@prisma/client";
import type { UserRepository } from "../users/user.repository";
import { comparePassword, hashPassword } from "../../utils/password";
import { signAccessToken } from "../../utils/jwt";
import { ApiError } from "../../utils/ApiError";
import type { PublicUser } from "../users/user.model";

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export class AuthService {
  constructor(private readonly userRepository: UserRepository) {}

  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    try {
      const user = await this.userRepository.create({
        name: input.name,
        email: input.email,
        password: await hashPassword(input.password)
      });
      return { user, token: signAccessToken(user.id, user.role) };
    } catch (error) {
      if (isUniqueViolation(error, "email")) {
        throw new ApiError(409, "An account with this email already exists", "EMAIL_ALREADY_EXISTS");
      }
      throw error;
    }
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user || !(await comparePassword(input.password, user.password))) {
      throw new ApiError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }

    const { password: _password, ...publicUser } = user;
    return { user: publicUser, token: signAccessToken(user.id, user.role) };
  }

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await this.userRepository.findPublicById(userId);
    if (!user) {
      throw new ApiError(401, "Authenticated user no longer exists", "UNAUTHORIZED");
    }
    return user;
  }
}

const isUniqueViolation = (error: unknown, field: string): boolean => {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
    return false;
  }
  const target = error.meta?.target;
  return Array.isArray(target)
    ? target.includes(field)
    : typeof target === "string" && target.includes(field);
};

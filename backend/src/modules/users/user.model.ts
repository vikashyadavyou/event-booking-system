import type { UserRole } from "@prisma/client";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export type NewUser = Pick<PublicUser, "name" | "email"> & {
  password: string;
  role?: UserRole;
};

import type { Prisma, PrismaClient, User, UserRole } from "@prisma/client";
import type { PublicUser } from "./user.model";

export interface UserListFilters {
  page: number;
  limit: number;
  search?: string;
  role?: UserRole;
}

export interface UserRepository {
  create(input: Pick<User, "name" | "email" | "password">): Promise<PublicUser>;
  findByEmail(email: string): Promise<User | null>;
  findPublicById(id: string): Promise<PublicUser | null>;
  list(filters: UserListFilters): Promise<{ items: PublicUser[]; total: number }>;
}

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true
} satisfies Prisma.UserSelect;

const toPublicUser = (user: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}): PublicUser => user;

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: Pick<User, "name" | "email" | "password">): Promise<PublicUser> {
    const user = await this.prisma.user.create({
      data: input,
      select: publicUserSelect
    });
    return toPublicUser(user);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findPublicById(id: string): Promise<PublicUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: publicUserSelect
    });
    return user ? toPublicUser(user) : null;
  }

  async list(filters: UserListFilters): Promise<{ items: PublicUser[]; total: number }> {
    const where: Prisma.UserWhereInput = {
      ...(filters.role ? { role: filters.role } : {}),
      ...(filters.search
        ? {
            OR: [
              { name: { contains: filters.search, mode: "insensitive" } },
              { email: { contains: filters.search, mode: "insensitive" } }
            ]
          }
        : {})
    };

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: publicUserSelect,
        orderBy: { createdAt: "desc" },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit
      }),
      this.prisma.user.count({ where })
    ]);

    return { items: users.map(toPublicUser), total };
  }
}

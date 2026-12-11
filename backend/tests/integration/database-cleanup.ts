import { prisma } from "../../src/config/database";
import { env } from "../../src/config/env";

export const cleanupTestDatabase = async (): Promise<void> => {
  if (
    process.env.RUN_DB_INTEGRATION !== "true" ||
    process.env.TEST_DATABASE_URL_VERIFIED !== "true" ||
    env.NODE_ENV !== "test" ||
    !env.DATABASE_URL_TEST ||
    env.DATABASE_URL !== env.DATABASE_URL_TEST
  ) {
    throw new Error("Refusing to clean the database: DATABASE_URL must match DATABASE_URL_TEST in test mode");
  }

  await prisma.$transaction([
    prisma.booking.deleteMany(),
    prisma.event.deleteMany(),
    prisma.user.deleteMany()
  ]);
};

import dotenv from "dotenv";
import { resolve } from "node:path";

process.env.NODE_ENV = "test";
process.env.PORT = process.env.PORT ?? "4000";
dotenv.config({ path: resolve(__dirname, "../../.env") });

const configuredDatabaseUrl = process.env.DATABASE_URL;
const configuredTestDatabaseUrl = process.env.DATABASE_URL_TEST;
if (
  configuredTestDatabaseUrl &&
  configuredDatabaseUrl &&
  configuredTestDatabaseUrl === configuredDatabaseUrl
) {
  throw new Error("DATABASE_URL_TEST must be different from DATABASE_URL");
}

if (configuredTestDatabaseUrl) {
  process.env.DATABASE_URL = configuredTestDatabaseUrl;
  process.env.TEST_DATABASE_URL_VERIFIED = "true";
} else {
  process.env.DATABASE_URL =
    "postgresql://postgres:postgres@localhost:5432/event_booking_test?schema=public";
}

process.env.JWT_SECRET =
  process.env.JWT_SECRET ?? "test-only-secret-that-is-at-least-thirty-two-characters";
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "1h";
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:3000";

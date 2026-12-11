import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { openApiSpec } from "./config/swagger";
import { prisma } from "./config/database";
import { errorHandler } from "./middlewares/errorHandler";
import { notFound } from "./middlewares/notFound";
import { AdminService } from "./modules/admin/admin.service";
import { AuthService } from "./modules/auth/auth.service";
import { BookingService } from "./modules/bookings/booking.service";
import { PrismaBookingRepository } from "./modules/bookings/booking.repository";
import { PrismaEventRepository } from "./modules/events/event.repository";
import { EventService } from "./modules/events/event.service";
import { PrismaUserRepository } from "./modules/users/user.repository";
import { createApiRouter, type ApiServices } from "./routes";

const createDefaultServices = (): ApiServices => {
  const userRepository = new PrismaUserRepository(prisma);
  const bookingService = new BookingService(new PrismaBookingRepository(prisma));
  return {
    authService: new AuthService(userRepository),
    eventService: new EventService(new PrismaEventRepository(prisma)),
    bookingService,
    adminService: new AdminService(userRepository, bookingService)
  };
};

export const createApp = (overrides: Partial<ApiServices> = {}) => {
  const services = { ...createDefaultServices(), ...overrides };
  const app = express();

  app.use(helmet());
  app.use(cors({
    origin: env.CORS_ORIGINS, methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"], credentials: true
  }));
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
  app.get("/health", (_req, res) => res.status(200).json({ success: true, data: { status: "ok" } }));
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.use("/api/v1", createApiRouter(services));
  app.use(notFound);
  app.use(errorHandler);

  return app;
};

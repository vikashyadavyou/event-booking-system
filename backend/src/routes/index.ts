import { Router } from "express";
import type { AdminService } from "../modules/admin/admin.service";
import type { AuthService } from "../modules/auth/auth.service";
import type { BookingService } from "../modules/bookings/booking.service";
import type { EventService } from "../modules/events/event.service";
import { createAdminRouter } from "../modules/admin/admin.routes";
import { createAuthRouter } from "../modules/auth/auth.routes";
import { createBookingRouter } from "../modules/bookings/booking.routes";
import { createEventRouter } from "../modules/events/event.routes";

export interface ApiServices {
  authService: AuthService;
  eventService: EventService;
  bookingService: BookingService;
  adminService: AdminService;
}

export const createApiRouter = (services: ApiServices): Router => {
  const router = Router();
  router.use("/auth", createAuthRouter(services.authService));
  router.use("/events", createEventRouter(services.eventService));
  router.use("/bookings", createBookingRouter(services.bookingService));
  router.use("/admin", createAdminRouter(services.adminService));
  return router;
};

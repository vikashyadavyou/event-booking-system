import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { validateQuery } from "../../middlewares/validate";
import { adminBookingsQuerySchema } from "../bookings/booking.validation";
import { adminUsersQuerySchema } from "./admin.validation";
import type { AdminService } from "./admin.service";
import { listAdminBookingsController, listAdminUsersController } from "./admin.controller";

export const createAdminRouter = (service: AdminService): Router => {
  const router = Router();
  const adminOnly = [authenticate, authorize("ADMIN")];

  /**
   * @openapi
   * /api/v1/admin/users:
   *   get:
   *     tags: [Admin]
   *     summary: List users (ADMIN only; password hashes are never returned)
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: page
   *         schema: { type: integer, minimum: 1, default: 1 }
   *       - in: query
   *         name: limit
   *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
   *       - in: query
   *         name: role
   *         schema: { type: string, enum: [USER, ADMIN] }
   *       - in: query
   *         name: search
   *         schema: { type: string }
   *     responses:
   *       200:
   *         description: Safe user list and pagination metadata
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid JWT }
   *       403: { description: ADMIN role required }
   *       422: { description: Invalid query parameters }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.get(
    "/users",
    ...adminOnly,
    validateQuery(adminUsersQuerySchema),
    listAdminUsersController(service)
  );

  /**
   * @openapi
   * /api/v1/admin/bookings:
   *   get:
   *     tags: [Admin]
   *     summary: List all bookings (ADMIN only)
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: page
   *         schema: { type: integer, minimum: 1, default: 1 }
   *       - in: query
   *         name: limit
   *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
   *       - in: query
   *         name: status
   *         schema: { type: string, enum: [CONFIRMED, CANCELLED] }
   *       - in: query
   *         name: userId
   *         schema: { type: string, format: uuid }
   *       - in: query
   *         name: eventId
   *         schema: { type: string, format: uuid }
   *     responses:
   *       200:
   *         description: Bookings with safe user/event summaries
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid JWT }
   *       403: { description: ADMIN role required }
   *       422: { description: Invalid query parameters }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.get(
    "/bookings",
    ...adminOnly,
    validateQuery(adminBookingsQuerySchema),
    listAdminBookingsController(service)
  );

  return router;
};

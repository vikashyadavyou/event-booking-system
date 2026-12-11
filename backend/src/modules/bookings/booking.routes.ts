import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { validateBody, validateParams, validateQuery } from "../../middlewares/validate";
import type { BookingService } from "./booking.service";
import {
  adminBookingsQuerySchema,
  bookingCreationSchema,
  bookingIdParamsSchema,
  myBookingsQuerySchema
} from "./booking.validation";
import {
  cancelBookingController,
  createBookingController,
  getBookingController,
  listAdminBookingsController,
  listMyBookingsController
} from "./booking.controller";

export const createBookingRouter = (service: BookingService): Router => {
  const router = Router();

  /**
   * @openapi
   * /api/v1/bookings:
   *   post:
   *     tags: [Bookings]
   *     summary: Book seats for an event
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreateBookingRequest'
   *     responses:
   *       201:
   *         description: Booking created; total price is calculated by the server
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid JWT }
   *       404: { description: Event not found }
   *       409: { description: Past event, insufficient seats, or active booking already exists }
   *       422: { description: Invalid request body }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.post("/", authenticate, validateBody(bookingCreationSchema), createBookingController(service));

  /**
   * @openapi
   * /api/v1/bookings/my:
   *   get:
   *     tags: [Bookings]
   *     summary: List the authenticated user's bookings
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: page
   *         schema: { type: integer, minimum: 1, default: 1 }
   *       - in: query
   *         name: limit
   *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
   *     responses:
   *       200:
   *         description: Owner's bookings and pagination metadata
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid JWT }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.get("/my", authenticate, validateQuery(myBookingsQuerySchema), listMyBookingsController(service));

  /**
   * @openapi
   * /api/v1/bookings/{id}:
   *   get:
   *     tags: [Bookings]
   *     summary: Get a booking (owner or ADMIN)
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     responses:
   *       200:
   *         description: Booking details
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid JWT }
   *       404: { description: Booking not found or not owned by user }
   *       422: { description: Invalid booking ID }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.get("/:id", authenticate, validateParams(bookingIdParamsSchema), getBookingController(service));

  /**
   * @openapi
   * /api/v1/bookings/{id}/cancel:
   *   patch:
   *     tags: [Bookings]
   *     summary: Cancel an owned booking before its event starts
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     responses:
   *       200:
   *         description: Booking cancelled and seats restored
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid JWT }
   *       404: { description: Booking not found or not owned by user }
   *       409: { description: Already cancelled or cancellation window closed }
   *       422: { description: Invalid booking ID }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.patch(
    "/:id/cancel",
    authenticate,
    validateParams(bookingIdParamsSchema),
    cancelBookingController(service)
  );

  return router;
};

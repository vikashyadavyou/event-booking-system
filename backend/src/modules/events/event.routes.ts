import { Router } from "express";
import type { EventService } from "./event.service";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { validateBody, validateParams, validateQuery } from "../../middlewares/validate";
import {
  createEventSchema,
  eventIdParamsSchema,
  listEventsQuerySchema,
  updateEventSchema
} from "./event.validation";
import {
  createEventController,
  deleteEventController,
  getEventController,
  listEventsController,
  updateEventController
} from "./event.controller";

export const createEventRouter = (eventService: EventService): Router => {
  const router = Router();

  /**
   * @openapi
   * /api/v1/events:
   *   post:
   *     tags: [Events]
   *     summary: Create an event (ADMIN only)
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/CreateEventRequest'
   *     responses:
   *       201:
   *         description: Event created
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid JWT }
   *       403: { description: ADMIN role required }
   *       409: { description: Event code already exists }
   *       422: { description: Invalid request body }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.post(
    "/",
    authenticate,
    authorize("ADMIN"),
    validateBody(createEventSchema),
    createEventController(eventService)
  );

  /**
   * @openapi
   * /api/v1/events:
   *   get:
   *     tags: [Events]
   *     summary: List events
   *     parameters:
   *       - in: query
   *         name: page
   *         schema: { type: integer, minimum: 1, default: 1 }
   *       - in: query
   *         name: limit
   *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
   *       - in: query
   *         name: search
   *         schema: { type: string }
   *       - in: query
   *         name: location
   *         schema: { type: string }
   *       - in: query
   *         name: from
   *         schema: { type: string, format: date-time }
   *       - in: query
   *         name: to
   *         schema: { type: string, format: date-time }
   *     responses:
   *       200:
   *         description: Events and pagination metadata
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       422: { description: Invalid query parameters }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.get("/", validateQuery(listEventsQuerySchema), listEventsController(eventService));

  /**
   * @openapi
   * /api/v1/events/{id}:
   *   get:
   *     tags: [Events]
   *     summary: Get an event
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     responses:
   *       200:
   *         description: Event details
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       404: { description: Event not found }
   *       422: { description: Invalid event ID }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.get("/:id", validateParams(eventIdParamsSchema), getEventController(eventService));

  /**
   * @openapi
   * /api/v1/events/{id}:
   *   put:
   *     tags: [Events]
   *     summary: Update an event (ADMIN only)
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/UpdateEventRequest'
   *     responses:
   *       200:
   *         description: Event updated
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid JWT }
   *       403: { description: ADMIN role required }
   *       404: { description: Event not found }
   *       409: { description: Event inventory conflict }
   *       422: { description: Invalid request }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.put(
    "/:id",
    authenticate,
    authorize("ADMIN"),
    validateParams(eventIdParamsSchema),
    validateBody(updateEventSchema),
    updateEventController(eventService)
  );

  /**
   * @openapi
   * /api/v1/events/{id}:
   *   delete:
   *     tags: [Events]
   *     summary: Delete an event (ADMIN only; events with booking history cannot be deleted)
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema: { type: string, format: uuid }
   *     responses:
   *       200:
   *         description: Event deleted
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid JWT }
   *       403: { description: ADMIN role required }
   *       404: { description: Event not found }
   *       409: { description: Event has booking history }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.delete(
    "/:id",
    authenticate,
    authorize("ADMIN"),
    validateParams(eventIdParamsSchema),
    deleteEventController(eventService)
  );

  return router;
};

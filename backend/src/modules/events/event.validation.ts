import { z } from "zod";
import { paginationSchema } from "../../utils/pagination";

const futureDate = z
  .iso
  .datetime({ offset: true })
  .refine((value) => new Date(value).getTime() > Date.now(), "Event date must be in the future")
  .transform((value) => new Date(value));

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(2).max(40).regex(/^[A-Z0-9_-]+$/, "Use uppercase letters, numbers, underscores, or hyphens"),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(1).max(10000),
  location: z.string().trim().min(2).max(255),
  eventDate: futureDate,
  totalSeats: z.number().int().positive(),
  availableSeats: z.number().int().positive(),
  ticketPrice: z.number().finite().nonnegative().max(99999999.99)
}).refine((data) => data.availableSeats <= data.totalSeats, {
  path: ["availableSeats"],
  message: "Available seats cannot exceed total seats"
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().min(1).max(10000).optional(),
  location: z.string().trim().min(2).max(255).optional(),
  eventDate: futureDate.optional(),
  totalSeats: z.number().int().positive().optional(),
  availableSeats: z.number().int().nonnegative().optional(),
  ticketPrice: z.number().finite().nonnegative().max(99999999.99).optional()
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field must be provided"
});

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const eventIdParamsSchema = z.object({
  id: z.uuid()
});

export const listEventsQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(100).optional(),
  location: z.string().trim().min(1).max(255).optional(),
  from: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
  to: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional()
}).refine((query) => !query.from || !query.to || query.from <= query.to, {
  path: ["to"],
  message: "The 'to' date must be greater than or equal to 'from'"
});

export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;

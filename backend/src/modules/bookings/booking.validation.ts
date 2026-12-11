import { z } from "zod";
import { paginationSchema } from "../../utils/pagination";

export const bookingCreationSchema = z.object({
  eventId: z.uuid(),
  numberOfTickets: z.number().int().min(1)
});

export const bookingCancellationSchema = z.object({
  reason: z.string().trim().max(500).optional()
});

export const bookingIdParamsSchema = z.object({
  id: z.uuid()
});

export const myBookingsQuerySchema = paginationSchema;

export const adminBookingsQuerySchema = paginationSchema.extend({
  status: z.enum(["CONFIRMED", "CANCELLED"]).optional(),
  userId: z.uuid().optional(),
  eventId: z.uuid().optional()
});

export type CreateBookingInput = z.infer<typeof bookingCreationSchema>;
export type MyBookingsQuery = z.infer<typeof myBookingsQuerySchema>;
export type AdminBookingsQuery = z.infer<typeof adminBookingsQuerySchema>;

import type { BookingStatus } from "@prisma/client";

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  numberOfTickets: number;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
}

import {
  BookingStatus,
  Prisma,
  type PrismaClient
} from "@prisma/client";
import type { AdminBookingsQuery, CreateBookingInput, MyBookingsQuery } from "./booking.validation";

export interface BookingView {
  id: string;
  userId: string;
  eventId: string;
  numberOfTickets: number;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: {
    id: string;
    eventCode: string;
    title: string;
    location: string;
    eventDate: Date;
    ticketPrice: string;
  };
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export type CreateBookingResult =
  | { kind: "created"; booking: BookingView }
  | { kind: "event-not-found" | "event-past" | "insufficient-seats" | "duplicate" };

export type CancelBookingResult =
  | { kind: "cancelled"; booking: BookingView }
  | { kind: "not-found" | "already-cancelled" | "event-started" };

export interface BookingRepository {
  createForUser(userId: string, input: CreateBookingInput): Promise<CreateBookingResult>;
  listForUser(userId: string, query: MyBookingsQuery): Promise<{ items: BookingView[]; total: number }>;
  findForUserOrAdmin(id: string, userId: string, isAdmin: boolean): Promise<BookingView | null>;
  cancelForUser(id: string, userId: string, now: Date): Promise<CancelBookingResult>;
  listAll(query: AdminBookingsQuery): Promise<{ items: BookingView[]; total: number }>;
}

const bookingInclude = {
  event: {
    select: {
      id: true,
      eventCode: true,
      title: true,
      location: true,
      eventDate: true,
      ticketPrice: true
    }
  }
} satisfies Prisma.BookingInclude;

const adminBookingInclude = {
  ...bookingInclude,
  user: { select: { id: true, name: true, email: true } }
} satisfies Prisma.BookingInclude;

type BookingWithEvent = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;
type BookingWithUserAndEvent = Prisma.BookingGetPayload<{ include: typeof adminBookingInclude }>;

const toBookingView = (booking: BookingWithEvent | BookingWithUserAndEvent): BookingView => ({
  id: booking.id,
  userId: booking.userId,
  eventId: booking.eventId,
  numberOfTickets: booking.numberOfTickets,
  totalPrice: booking.totalPrice.toFixed(2),
  status: booking.status,
  bookedAt: booking.bookedAt,
  cancelledAt: booking.cancelledAt,
  event: {
    ...booking.event,
    ticketPrice: booking.event.ticketPrice.toFixed(2)
  },
  ...("user" in booking
    ? { user: { id: booking.user.id, name: booking.user.name, email: booking.user.email } }
    : {})
});

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createForUser(userId: string, input: CreateBookingInput): Promise<CreateBookingResult> {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        const now = new Date();
        const reservation = await transaction.event.updateMany({
          where: {
            id: input.eventId,
            eventDate: { gt: now },
            availableSeats: { gte: input.numberOfTickets }
          },
          data: { availableSeats: { decrement: input.numberOfTickets } }
        });

        if (reservation.count === 0) {
          const event = await transaction.event.findUnique({
            where: { id: input.eventId },
            select: { eventDate: true, availableSeats: true }
          });
          if (!event) {
            return { kind: "event-not-found" } as const;
          }
          if (event.eventDate <= now) {
            return { kind: "event-past" } as const;
          }
          return { kind: "insufficient-seats" } as const;
        }

        const event = await transaction.event.findUniqueOrThrow({ where: { id: input.eventId } });
        const booking = await transaction.booking.create({
          data: {
            userId,
            eventId: event.id,
            numberOfTickets: input.numberOfTickets,
            totalPrice: event.ticketPrice.mul(input.numberOfTickets)
          },
          include: bookingInclude
        });
        return { kind: "created", booking: toBookingView(booking) } as const;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return { kind: "duplicate" };
      }
      throw error;
    }
  }

  async listForUser(userId: string, query: MyBookingsQuery): Promise<{ items: BookingView[]; total: number }> {
    const where: Prisma.BookingWhereInput = { userId };
    const [bookings, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: bookingInclude,
        orderBy: { bookedAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit
      }),
      this.prisma.booking.count({ where })
    ]);
    return { items: bookings.map(toBookingView), total };
  }

  async findForUserOrAdmin(id: string, userId: string, isAdmin: boolean): Promise<BookingView | null> {
    const booking = await this.prisma.booking.findFirst({
      where: { id, ...(!isAdmin ? { userId } : {}) },
      include: bookingInclude
    });
    return booking ? toBookingView(booking) : null;
  }

  async cancelForUser(id: string, userId: string, now: Date): Promise<CancelBookingResult> {
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.booking.findFirst({
        where: { id, userId },
        include: { event: { select: { eventDate: true } } }
      });
      if (!current) {
        return { kind: "not-found" } as const;
      }
      if (current.status === BookingStatus.CANCELLED) {
        return { kind: "already-cancelled" } as const;
      }
      if (current.event.eventDate <= now) {
        return { kind: "event-started" } as const;
      }

      const changed = await transaction.booking.updateMany({
        where: {
          id,
          userId,
          status: BookingStatus.CONFIRMED,
          event: { eventDate: { gt: now } }
        },
        data: { status: BookingStatus.CANCELLED, cancelledAt: now }
      });
      if (changed.count === 0) {
        const latest = await transaction.booking.findFirst({
          where: { id, userId },
          include: { event: { select: { eventDate: true } } }
        });
        if (!latest) {
          return { kind: "not-found" } as const;
        }
        if (latest.status === BookingStatus.CANCELLED) {
          return { kind: "already-cancelled" } as const;
        }
        return { kind: "event-started" } as const;
      }

      await transaction.event.update({
        where: { id: current.eventId },
        data: { availableSeats: { increment: current.numberOfTickets } }
      });
      const booking = await transaction.booking.findUniqueOrThrow({
        where: { id },
        include: bookingInclude
      });
      return { kind: "cancelled", booking: toBookingView(booking) } as const;
    });
  }

  async listAll(query: AdminBookingsQuery): Promise<{ items: BookingView[]; total: number }> {
    const where: Prisma.BookingWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.eventId ? { eventId: query.eventId } : {})
    };
    const [bookings, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: adminBookingInclude,
        orderBy: { bookedAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit
      }),
      this.prisma.booking.count({ where })
    ]);
    return { items: bookings.map(toBookingView), total };
  }
}

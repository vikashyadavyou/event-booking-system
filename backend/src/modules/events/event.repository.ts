import { Prisma, type PrismaClient } from "@prisma/client";
import type { CreateEventInput, ListEventsQuery, UpdateEventInput } from "./event.validation";

export interface EventRecord {
  id: string;
  eventCode: string;
  title: string;
  description: string;
  location: string;
  eventDate: Date;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventRepository {
  create(input: CreateEventInput): Promise<EventRecord>;
  findById(id: string): Promise<EventRecord | null>;
  list(query: ListEventsQuery): Promise<{ items: EventRecord[]; total: number }>;
  update(
    id: string,
    input: UpdateEventInput & { availableSeats?: number },
    expected: { totalSeats: number; availableSeats: number }
  ): Promise<
    | { kind: "updated"; event: EventRecord }
    | { kind: "not-found" }
    | { kind: "changed" }
  >;
  delete(id: string): Promise<"deleted" | "not-found" | "has-bookings">;
}

const toEventRecord = (event: {
  id: string;
  eventCode: string;
  title: string;
  description: string;
  location: string;
  eventDate: Date;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: Prisma.Decimal;
  createdAt: Date;
  updatedAt: Date;
}): EventRecord => ({
  ...event,
  ticketPrice: event.ticketPrice.toFixed(2)
});

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateEventInput): Promise<EventRecord> {
    const event = await this.prisma.event.create({
      data: {
        ...input,
        ticketPrice: new Prisma.Decimal(input.ticketPrice)
      }
    });
    return toEventRecord(event);
  }

  async findById(id: string): Promise<EventRecord | null> {
    const event = await this.prisma.event.findUnique({ where: { id } });
    return event ? toEventRecord(event) : null;
  }

  async list(query: ListEventsQuery): Promise<{ items: EventRecord[]; total: number }> {
    const where: Prisma.EventWhereInput = {
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: "insensitive" } },
              { description: { contains: query.search, mode: "insensitive" } },
              { eventCode: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(query.location
        ? { location: { contains: query.location, mode: "insensitive" } }
        : {}),
      ...(query.from || query.to
        ? {
            eventDate: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {})
            }
          }
        : {})
    };

    const [events, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: { eventDate: "asc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit
      }),
      this.prisma.event.count({ where })
    ]);

    return { items: events.map(toEventRecord), total };
  }

  async update(
    id: string,
    input: UpdateEventInput & { availableSeats?: number },
    expected: { totalSeats: number; availableSeats: number }
  ): Promise<
    | { kind: "updated"; event: EventRecord }
    | { kind: "not-found" }
    | { kind: "changed" }
  > {
    const data: Prisma.EventUpdateManyMutationInput = {
      ...input,
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: new Prisma.Decimal(input.ticketPrice) }
        : {})
    };
    const result = await this.prisma.event.updateMany({
      where: { id, totalSeats: expected.totalSeats, availableSeats: expected.availableSeats },
      data
    });

    if (result.count === 0) {
      const current = await this.prisma.event.findUnique({ where: { id }, select: { id: true } });
      return current ? { kind: "changed" } : { kind: "not-found" };
    }

    const event = await this.prisma.event.findUniqueOrThrow({ where: { id } });
    return { kind: "updated", event: toEventRecord(event) };
  }

  async delete(id: string): Promise<"deleted" | "not-found" | "has-bookings"> {
    try {
      await this.prisma.event.delete({ where: { id } });
      return "deleted";
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") {
          return "not-found";
        }
        if (error.code === "P2003") {
          return "has-bookings";
        }
      }
      throw error;
    }
  }
}

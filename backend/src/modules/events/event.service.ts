import { Prisma } from "@prisma/client";
import type { CreateEventInput, ListEventsQuery, UpdateEventInput } from "./event.validation";
import type { EventRecord, EventRepository } from "./event.repository";
import { ApiError } from "../../utils/ApiError";

export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    try {
      return await this.eventRepository.create(input);
    } catch (error) {
      if (isUniqueViolation(error, "eventCode")) {
        throw new ApiError(409, "An event with this event code already exists", "DUPLICATE_EVENT_CODE");
      }
      throw error;
    }
  }

  listEvents(query: ListEventsQuery): Promise<{ items: EventRecord[]; total: number }> {
    return this.eventRepository.list(query);
  }

  async getEvent(id: string): Promise<EventRecord> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new ApiError(404, "Event not found", "EVENT_NOT_FOUND");
    }
    return event;
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const current = await this.eventRepository.findById(id);
    if (!current) {
      throw new ApiError(404, "Event not found", "EVENT_NOT_FOUND");
    }

    const soldSeats = current.totalSeats - current.availableSeats;
    const nextTotalSeats = input.totalSeats ?? current.totalSeats;
    if (nextTotalSeats < soldSeats) {
      throw new ApiError(409, "Total seats cannot be lower than already booked seats", "SEAT_CAPACITY_CONFLICT");
    }

    const nextAvailableSeats =
      input.availableSeats ??
      (input.totalSeats === undefined ? current.availableSeats : nextTotalSeats - soldSeats);

    if (nextAvailableSeats + soldSeats > nextTotalSeats) {
      throw new ApiError(409, "Available seats would exceed the remaining capacity", "SEAT_CAPACITY_CONFLICT");
    }

    try {
      const result = await this.eventRepository.update(
        id,
        { ...input, availableSeats: nextAvailableSeats },
        { totalSeats: current.totalSeats, availableSeats: current.availableSeats }
      );
      if (result.kind === "not-found") {
        throw new ApiError(404, "Event not found", "EVENT_NOT_FOUND");
      }
      if (result.kind === "changed") {
        throw new ApiError(409, "Event inventory changed; retry the update", "EVENT_CHANGED");
      }
      return result.event;
    } catch (error) {
      if (isUniqueViolation(error, "eventCode")) {
        throw new ApiError(409, "An event with this event code already exists", "DUPLICATE_EVENT_CODE");
      }
      throw error;
    }
  }

  async deleteEvent(id: string): Promise<void> {
    const result = await this.eventRepository.delete(id);
    if (result === "not-found") {
      throw new ApiError(404, "Event not found", "EVENT_NOT_FOUND");
    }
    if (result === "has-bookings") {
      throw new ApiError(409, "An event with booking history cannot be deleted", "EVENT_HAS_BOOKINGS");
    }
  }
}

const isUniqueViolation = (error: unknown, field: string): boolean => {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
    return false;
  }
  const target = error.meta?.target;
  return Array.isArray(target)
    ? target.includes(field)
    : typeof target === "string" && target.includes(field);
};

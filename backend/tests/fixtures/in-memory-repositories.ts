import { BookingStatus, Prisma, UserRole, type User } from "@prisma/client";
import type { BookingView, BookingRepository, CreateBookingResult, CancelBookingResult } from "../../src/modules/bookings/booking.repository";
import type { AdminBookingsQuery, CreateBookingInput, MyBookingsQuery } from "../../src/modules/bookings/booking.validation";
import type { EventRecord, EventRepository } from "../../src/modules/events/event.repository";
import type { CreateEventInput, ListEventsQuery, UpdateEventInput } from "../../src/modules/events/event.validation";
import type { PublicUser } from "../../src/modules/users/user.model";
import type { UserListFilters, UserRepository } from "../../src/modules/users/user.repository";

const uuid = (value: number): string =>
  `00000000-0000-4000-8000-${value.toString(16).padStart(12, "0")}`;

export class InMemoryEventRepository implements EventRepository {
  private readonly events = new Map<string, EventRecord>();
  private nextId = 100;

  async create(input: CreateEventInput): Promise<EventRecord> {
    if ([...this.events.values()].some((event) => event.eventCode === input.eventCode)) {
      throw new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
        meta: { target: ["eventCode"] }
      });
    }

    const now = new Date();
    const event: EventRecord = {
      ...input,
      id: uuid(this.nextId++),
      ticketPrice: input.ticketPrice.toFixed(2),
      createdAt: now,
      updatedAt: now
    };
    this.events.set(event.id, event);
    return event;
  }

  async findById(id: string): Promise<EventRecord | null> {
    return this.events.get(id) ?? null;
  }

  async list(query: ListEventsQuery): Promise<{ items: EventRecord[]; total: number }> {
    const matching = [...this.events.values()]
      .filter((event) => !query.search || `${event.title} ${event.description} ${event.eventCode}`.toLowerCase().includes(query.search.toLowerCase()))
      .filter((event) => !query.location || event.location.toLowerCase().includes(query.location.toLowerCase()))
      .filter((event) => !query.from || event.eventDate >= query.from)
      .filter((event) => !query.to || event.eventDate <= query.to)
      .sort((left, right) => left.eventDate.getTime() - right.eventDate.getTime());
    const offset = (query.page - 1) * query.limit;
    return { items: matching.slice(offset, offset + query.limit), total: matching.length };
  }

  async update(
    id: string,
    input: UpdateEventInput & { availableSeats?: number },
    expected: { totalSeats: number; availableSeats: number }
  ): Promise<{ kind: "updated"; event: EventRecord } | { kind: "not-found" } | { kind: "changed" }> {
    const event = this.events.get(id);
    if (!event) {
      return { kind: "not-found" };
    }
    if (event.totalSeats !== expected.totalSeats || event.availableSeats !== expected.availableSeats) {
      return { kind: "changed" };
    }
    const updated = {
      ...event,
      ...input,
      ticketPrice: input.ticketPrice?.toFixed(2) ?? event.ticketPrice,
      updatedAt: new Date()
    };
    this.events.set(id, updated);
    return { kind: "updated", event: updated };
  }

  async delete(id: string): Promise<"deleted" | "not-found" | "has-bookings"> {
    if (!this.events.delete(id)) {
      return "not-found";
    }
    return "deleted";
  }

  getMutable(id: string): EventRecord | undefined {
    return this.events.get(id);
  }
}

export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();
  private nextId = 1;

  seed(role: UserRole, email: string): User {
    const now = new Date();
    const user: User = {
      id: uuid(this.nextId++),
      name: role === UserRole.ADMIN ? "Admin User" : "Test User",
      email,
      password: "$2b$12$4G9Klg1lVoGkCuxMNO/5re/2uB6zdyCq3T5z9K8l9QY1xmubR4Bim",
      role,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(user.id, user);
    return user;
  }

  async create(input: Pick<User, "name" | "email" | "password">): Promise<PublicUser> {
    if ([...this.users.values()].some((user) => user.email === input.email)) {
      throw new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
        meta: { target: ["email"] }
      });
    }
    const now = new Date();
    const user: User = {
      id: uuid(this.nextId++),
      ...input,
      role: UserRole.USER,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(user.id, user);
    return this.toPublic(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return [...this.users.values()].find((user) => user.email === email) ?? null;
  }

  async findPublicById(id: string): Promise<PublicUser | null> {
    const user = this.users.get(id);
    return user ? this.toPublic(user) : null;
  }

  findPublicByIdSync(id: string): PublicUser | null {
    const user = this.users.get(id);
    return user ? this.toPublic(user) : null;
  }

  async list(filters: UserListFilters): Promise<{ items: PublicUser[]; total: number }> {
    const matching = [...this.users.values()]
      .filter((user) => !filters.role || user.role === filters.role)
      .filter((user) => !filters.search || `${user.name} ${user.email}`.toLowerCase().includes(filters.search.toLowerCase()))
      .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
    const offset = (filters.page - 1) * filters.limit;
    return { items: matching.slice(offset, offset + filters.limit).map((user) => this.toPublic(user)), total: matching.length };
  }

  private toPublic(user: User): PublicUser {
    const { password: _password, ...safeUser } = user;
    return safeUser;
  }
}

export class InMemoryBookingRepository implements BookingRepository {
  private readonly bookings = new Map<string, BookingView>();
  private nextId = 500;

  constructor(
    private readonly events: InMemoryEventRepository,
    private readonly users: InMemoryUserRepository
  ) {}

  async createForUser(userId: string, input: CreateBookingInput): Promise<CreateBookingResult> {
    const event = this.events.getMutable(input.eventId);
    if (!event) {
      return { kind: "event-not-found" };
    }
    if (event.eventDate <= new Date()) {
      return { kind: "event-past" };
    }
    if (event.availableSeats < input.numberOfTickets) {
      return { kind: "insufficient-seats" };
    }
    if ([...this.bookings.values()].some((booking) =>
      booking.userId === userId && booking.eventId === input.eventId && booking.status === BookingStatus.CONFIRMED
    )) {
      return { kind: "duplicate" };
    }
    event.availableSeats -= input.numberOfTickets;
    const booking: BookingView = {
      id: uuid(this.nextId++),
      userId,
      eventId: event.id,
      numberOfTickets: input.numberOfTickets,
      totalPrice: (Number(event.ticketPrice) * input.numberOfTickets).toFixed(2),
      status: BookingStatus.CONFIRMED,
      bookedAt: new Date(),
      cancelledAt: null,
      event: {
        id: event.id,
        eventCode: event.eventCode,
        title: event.title,
        location: event.location,
        eventDate: event.eventDate,
        ticketPrice: event.ticketPrice
      }
    };
    this.bookings.set(booking.id, booking);
    return { kind: "created", booking };
  }

  async listForUser(userId: string, query: MyBookingsQuery): Promise<{ items: BookingView[]; total: number }> {
    const matching = [...this.bookings.values()]
      .filter((booking) => booking.userId === userId)
      .sort((left, right) => right.bookedAt.getTime() - left.bookedAt.getTime());
    const offset = (query.page - 1) * query.limit;
    return { items: matching.slice(offset, offset + query.limit), total: matching.length };
  }

  async findForUserOrAdmin(id: string, userId: string, isAdmin: boolean): Promise<BookingView | null> {
    const booking = this.bookings.get(id);
    return booking && (isAdmin || booking.userId === userId) ? booking : null;
  }

  async cancelForUser(id: string, userId: string, now: Date): Promise<CancelBookingResult> {
    const booking = this.bookings.get(id);
    if (!booking || booking.userId !== userId) {
      return { kind: "not-found" };
    }
    if (booking.status === BookingStatus.CANCELLED) {
      return { kind: "already-cancelled" };
    }
    if (booking.event.eventDate <= now) {
      return { kind: "event-started" };
    }
    const event = this.events.getMutable(booking.eventId);
    if (!event) {
      return { kind: "not-found" };
    }
    event.availableSeats += booking.numberOfTickets;
    const cancelled = { ...booking, status: BookingStatus.CANCELLED, cancelledAt: now };
    this.bookings.set(id, cancelled);
    return { kind: "cancelled", booking: cancelled };
  }

  async listAll(query: AdminBookingsQuery): Promise<{ items: BookingView[]; total: number }> {
    const matching = [...this.bookings.values()]
      .filter((booking) => !query.status || booking.status === query.status)
      .filter((booking) => !query.userId || booking.userId === query.userId)
      .filter((booking) => !query.eventId || booking.eventId === query.eventId)
      .sort((left, right) => right.bookedAt.getTime() - left.bookedAt.getTime())
      .map((booking) => {
        const user = this.users.findPublicByIdSync(booking.userId);
        return user ? { ...booking, user: { id: user.id, name: user.name, email: user.email } } : booking;
      });
    const offset = (query.page - 1) * query.limit;
    return { items: matching.slice(offset, offset + query.limit), total: matching.length };
  }
}

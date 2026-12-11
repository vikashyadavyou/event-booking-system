import { UserRole } from "@prisma/client";
import request from "supertest";
import { AdminService } from "../../src/modules/admin/admin.service";
import { AuthService } from "../../src/modules/auth/auth.service";
import { BookingService } from "../../src/modules/bookings/booking.service";
import { EventService } from "../../src/modules/events/event.service";
import { createApp } from "../../src/app";
import { signAccessToken } from "../../src/utils/jwt";
import { makeCreateEventInput } from "../fixtures/event.factory";
import {
  InMemoryBookingRepository,
  InMemoryEventRepository,
  InMemoryUserRepository
} from "../fixtures/in-memory-repositories";

describe("Event Management API", () => {
  let app: ReturnType<typeof createApp>;
  let eventRepository: InMemoryEventRepository;
  let userRepository: InMemoryUserRepository;
  let adminId: string;
  let userId: string;
  let otherUserId: string;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;

  beforeEach(() => {
    eventRepository = new InMemoryEventRepository();
    userRepository = new InMemoryUserRepository();
    adminId = userRepository.seed(UserRole.ADMIN, "admin@example.com").id;
    userId = userRepository.seed(UserRole.USER, "user@example.com").id;
    otherUserId = userRepository.seed(UserRole.USER, "other@example.com").id;

    const bookingService = new BookingService(
      new InMemoryBookingRepository(eventRepository, userRepository)
    );
    app = createApp({
      authService: new AuthService(userRepository),
      eventService: new EventService(eventRepository),
      bookingService,
      adminService: new AdminService(userRepository, bookingService)
    });

    adminToken = signAccessToken(adminId, "ADMIN");
    userToken = signAccessToken(userId, "USER");
    otherUserToken = signAccessToken(otherUserId, "USER");
  });

  const createEvent = async (
    overrides: Partial<ReturnType<typeof makeCreateEventInput>> = {},
    token = adminToken
  ) => request(app)
    .post("/api/v1/events")
    .set("Authorization", `Bearer ${token}`)
    .send(makeCreateEventInput(overrides));

  it("registers users, refuses duplicate email, logs in, and returns the current safe profile", async () => {
    const registration = await request(app).post("/api/v1/auth/register").send({
      name: "New User",
      email: "new@example.com",
      password: "A-strong-password-123"
    });

    expect(registration.status).toBe(201);
    expect(registration.body.data.user).toMatchObject({
      email: "new@example.com",
      role: "USER"
    });
    expect(registration.body.data.user.password).toBeUndefined();
    expect(registration.body.data.token).toEqual(expect.any(String));

    const duplicate = await request(app).post("/api/v1/auth/register").send({
      name: "New User",
      email: "new@example.com",
      password: "A-strong-password-123"
    });
    expect(duplicate.status).toBe(409);

    const login = await request(app).post("/api/v1/auth/login").send({
      email: "new@example.com",
      password: "A-strong-password-123"
    });
    expect(login.status).toBe(200);
    const me = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${login.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe("new@example.com");
    expect(me.body.data.password).toBeUndefined();
  });

  it("rejects malformed registration and invalid login credentials", async () => {
    const invalidRegistration = await request(app)
      .post("/api/v1/auth/register")
      .send({ name: "x", email: "not-an-email", password: "short" });
    const invalidJson = await request(app)
      .post("/api/v1/auth/register")
      .set("Content-Type", "application/json")
      .send('{"email":');
    const invalidLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "missing@example.com", password: "wrong-password" });

    expect(invalidRegistration.status).toBe(422);
    expect(invalidJson.status).toBe(400);
    expect(invalidLogin.status).toBe(401);
  });

  it("requires a valid token for the current-user endpoint", async () => {
    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", "Bearer invalid.token.value");
    expect(response.status).toBe(401);
  });

  it("creates an event only for admins and rejects duplicates and invalid bodies", async () => {
    const successful = await createEvent({ eventCode: "CONF-API-1" });
    const duplicate = await createEvent({ eventCode: "CONF-API-1" });
    const invalid = await createEvent({ eventCode: "conf invalid", totalSeats: 0 });
    const missingFields = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});
    const forbidden = await createEvent({ eventCode: "CONF-USER-1" }, userToken);
    const unauthorized = await request(app)
      .post("/api/v1/events")
      .send(makeCreateEventInput({ eventCode: "CONF-NO-TOKEN" }));

    expect(successful.status).toBe(201);
    expect(duplicate.status).toBe(409);
    expect(invalid.status).toBe(422);
    expect(missingFields.status).toBe(422);
    expect(forbidden.status).toBe(403);
    expect(unauthorized.status).toBe(401);
  });

  it("lists, reads, updates, and deletes events with authorization and ID validation", async () => {
    const created = await createEvent({ eventCode: "CONF-CRUD-1" });
    const id = created.body.data.id as string;
    const list = await request(app).get("/api/v1/events?search=developer&page=1&limit=5");
    const get = await request(app).get(`/api/v1/events/${id}`);
    const missing = await request(app).get("/api/v1/events/00000000-0000-4000-8000-000000000099");
    const invalidId = await request(app).get("/api/v1/events/not-a-uuid");
    const forbiddenUpdate = await request(app)
      .put(`/api/v1/events/${id}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ title: "Updated" });
    const updated = await request(app)
      .put(`/api/v1/events/${id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "Updated Conference" });
    const deleted = await request(app)
      .delete(`/api/v1/events/${id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    const afterDelete = await request(app).get(`/api/v1/events/${id}`);

    expect(list.status).toBe(200);
    expect(list.body.data.pagination.total).toBe(1);
    expect(get.status).toBe(200);
    expect(missing.status).toBe(404);
    expect(invalidId.status).toBe(422);
    expect(forbiddenUpdate.status).toBe(403);
    expect(updated.body.data.title).toBe("Updated Conference");
    expect(deleted.status).toBe(200);
    expect(afterDelete.status).toBe(404);
  });

  it("books available seats, calculates the snapshot price, scopes access, and restores seats once on cancellation", async () => {
    const eventResponse = await createEvent({
      eventCode: "CONF-BOOKING-1",
      totalSeats: 3,
      availableSeats: 3,
      ticketPrice: 125.5
    });
    const eventId = eventResponse.body.data.id as string;
    const bookingResponse = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId, numberOfTickets: 2 });
    const bookingId = bookingResponse.body.data.id as string;

    expect(bookingResponse.status).toBe(201);
    expect(bookingResponse.body.data.totalPrice).toBe("251.00");

    const myBookings = await request(app)
      .get("/api/v1/bookings/my")
      .set("Authorization", `Bearer ${userToken}`);
    const otherOwnerRead = await request(app)
      .get(`/api/v1/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${otherUserToken}`);
    const cancelled = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    const repeatedCancellation = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    const eventAfterCancel = await request(app).get(`/api/v1/events/${eventId}`);

    expect(myBookings.status).toBe(200);
    expect(myBookings.body.data.items).toHaveLength(1);
    expect(otherOwnerRead.status).toBe(404);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe("CANCELLED");
    expect(repeatedCancellation.status).toBe(409);
    expect(eventAfterCancel.body.data.availableSeats).toBe(3);
  });

  it("rejects invalid quantities, missing events, overselling, and duplicate active bookings", async () => {
    const eventResponse = await createEvent({
      eventCode: "CONF-SEATS-1",
      totalSeats: 1,
      availableSeats: 1,
      ticketPrice: 20
    });
    const eventId = eventResponse.body.data.id as string;
    const invalidQuantity = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId, numberOfTickets: 0 });
    const notFound = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId: "00000000-0000-4000-8000-000000000099", numberOfTickets: 1 });
    const oversell = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId, numberOfTickets: 2 });
    const first = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId, numberOfTickets: 1 });
    const duplicate = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId, numberOfTickets: 1 });

    expect(invalidQuantity.status).toBe(422);
    expect(notFound.status).toBe(404);
    expect(oversell.status).toBe(409);
    expect(first.status).toBe(201);
    expect(duplicate.status).toBe(409);
  });

  it("does not allow bookings for events that have already started", async () => {
    const pastEvent = await eventRepository.create(makeCreateEventInput({
      eventCode: "CONF-PAST-1",
      eventDate: new Date("2000-01-01T00:00:00.000Z")
    }));
    const response = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId: pastEvent.id, numberOfTickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EVENT_ALREADY_STARTED");
  });

  it("restricts admin lists and never includes password hashes", async () => {
    const userForbidden = await request(app)
      .get("/api/v1/admin/users")
      .set("Authorization", `Bearer ${userToken}`);
    const adminUsers = await request(app)
      .get("/api/v1/admin/users?role=USER")
      .set("Authorization", `Bearer ${adminToken}`);
    const adminBookings = await request(app)
      .get("/api/v1/admin/bookings?status=CONFIRMED")
      .set("Authorization", `Bearer ${adminToken}`);
    const invalidFilter = await request(app)
      .get("/api/v1/admin/bookings?status=INVALID")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(userForbidden.status).toBe(403);
    expect(adminUsers.status).toBe(200);
    expect(adminUsers.body.data.items.every((user: { password?: string }) => !user.password)).toBe(true);
    expect(adminBookings.status).toBe(200);
    expect(invalidFilter.status).toBe(422);
  });
});

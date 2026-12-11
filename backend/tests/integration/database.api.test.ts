import { UserRole } from "@prisma/client";
import request from "supertest";
import { createApp } from "../../src/app";
import { prisma } from "../../src/config/database";
import { hashPassword } from "../../src/utils/password";
import { signAccessToken } from "../../src/utils/jwt";
import { cleanupTestDatabase } from "./database-cleanup";
import { makeCreateEventInput } from "../fixtures/event.factory";

const databaseTest =
  process.env.RUN_DB_INTEGRATION === "true" &&
  Boolean(process.env.DATABASE_URL_TEST);
const databaseDescribe = databaseTest ? describe : describe.skip;

databaseDescribe("PostgreSQL API integration", () => {
  const app = createApp();
  const password = "Database-test-password-123";
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;
  let userId: string;
  let otherUserId: string;

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await cleanupTestDatabase();
    const [admin, user, otherUser] = await Promise.all([
      prisma.user.create({
        data: {
          name: "Test Admin",
          email: "admin@example.test",
          password: await hashPassword(password),
          role: UserRole.ADMIN
        }
      }),
      prisma.user.create({
        data: {
          name: "Test User",
          email: "user@example.test",
          password: await hashPassword(password)
        }
      }),
      prisma.user.create({
        data: {
          name: "Other User",
          email: "other@example.test",
          password: await hashPassword(password)
        }
      })
    ]);

    userId = user.id;
    otherUserId = otherUser.id;
    adminToken = signAccessToken(admin.id, "ADMIN");
    userToken = signAccessToken(user.id, "USER");
    otherUserToken = signAccessToken(otherUser.id, "USER");
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const postEvent = (overrides: Partial<ReturnType<typeof makeCreateEventInput>> = {}, token = adminToken) =>
    request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${token}`)
      .send(makeCreateEventInput(overrides));

  it("persists registration/login and returns the authenticated profile without password data", async () => {
    const registration = await request(app).post("/api/v1/auth/register").send({
      name: "New Account",
      email: "new@example.test",
      password
    });
    expect(registration.status).toBe(201);
    expect(registration.body.data.user.password).toBeUndefined();
    expect((await request(app).post("/api/v1/auth/register").send({
      name: "Duplicate Account",
      email: "new@example.test",
      password
    })).status).toBe(409);

    const login = await request(app).post("/api/v1/auth/login").send({
      email: "new@example.test",
      password
    });
    expect(login.status).toBe(200);
    const me = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${login.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe("new@example.test");
    expect(me.body.data.password).toBeUndefined();
  });

  it("persists event CRUD, enforces admin access and maps uniqueness conflicts", async () => {
    const created = await postEvent({ eventCode: "DB-EVENT-1" });
    expect(created.status).toBe(201);
    expect((await postEvent({ eventCode: "DB-EVENT-1" })).status).toBe(409);
    expect((await postEvent({ eventCode: "DB-USER-EVENT" }, userToken)).status).toBe(403);
    expect((await postEvent({ eventCode: "BAD", totalSeats: 0 })).status).toBe(422);

    const eventId = created.body.data.id as string;
    expect((await request(app).get(`/api/v1/events/${eventId}`)).status).toBe(200);
    expect((await request(app).get("/api/v1/events?page=1&limit=5")).body.data.items).toHaveLength(1);
    const updated = await request(app)
      .put(`/api/v1/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ title: "Updated Database Event" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.title).toBe("Updated Database Event");
    expect((await request(app).get("/api/v1/events/not-a-uuid")).status).toBe(422);

    const deleteEvent = await postEvent({ eventCode: "DB-EVENT-DELETE" });
    expect((await request(app)
      .delete(`/api/v1/events/${deleteEvent.body.data.id}`)
      .set("Authorization", `Bearer ${adminToken}`)).status).toBe(200);
  });

  it("books transactionally, prevents overselling/duplicate active bookings, scopes ownership, and cancels once", async () => {
    const event = await postEvent({
      eventCode: "DB-BOOKING-1",
      totalSeats: 3,
      availableSeats: 3,
      ticketPrice: 10.25
    });
    const eventId = event.body.data.id as string;
    const booking = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId, numberOfTickets: 2 });
    expect(booking.status).toBe(201);
    expect(booking.body.data.totalPrice).toBe("20.50");
    expect((await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats).toBe(1);

    const duplicate = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId, numberOfTickets: 1 });
    const oversell = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${otherUserToken}`)
      .send({ eventId, numberOfTickets: 2 });
    expect(duplicate.status).toBe(409);
    expect(oversell.status).toBe(409);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats).toBe(1);

    const bookingId = booking.body.data.id as string;
    expect((await request(app).get("/api/v1/bookings/my")
      .set("Authorization", `Bearer ${userToken}`)).body.data.items).toHaveLength(1);
    expect((await request(app).get(`/api/v1/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${otherUserToken}`)).status).toBe(404);
    expect((await request(app).get(`/api/v1/bookings/${bookingId}`)
      .set("Authorization", `Bearer ${adminToken}`)).status).toBe(200);

    const cancellation = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    const repeated = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(cancellation.status).toBe(200);
    expect(repeated.status).toBe(409);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats).toBe(3);
    expect((await request(app).delete(`/api/v1/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)).status).toBe(409);
  });

  it("allows only one concurrent reservation for the final seat", async () => {
    const event = await postEvent({
      eventCode: "DB-CONCURRENT-1",
      totalSeats: 1,
      availableSeats: 1
    });
    const eventId = event.body.data.id as string;
    const attempts = await Promise.all([
      request(app).post("/api/v1/bookings")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ eventId, numberOfTickets: 1 }),
      request(app).post("/api/v1/bookings")
        .set("Authorization", `Bearer ${otherUserToken}`)
        .send({ eventId, numberOfTickets: 1 })
    ]);

    expect(attempts.map((response) => response.status).sort()).toEqual([201, 409]);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats).toBe(0);
    expect(await prisma.booking.count({ where: { eventId, status: "CONFIRMED" } })).toBe(1);
  });

  it("protects the admin lists and never returns password hashes", async () => {
    expect((await request(app).get("/api/v1/admin/users")
      .set("Authorization", `Bearer ${userToken}`)).status).toBe(403);
    const users = await request(app).get("/api/v1/admin/users?role=USER")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(users.status).toBe(200);
    expect(users.body.data.items).toHaveLength(2);
    expect(users.body.data.items.some((entry: { password?: string }) => entry.password)).toBe(false);

    const event = await postEvent({ eventCode: "DB-ADMIN-BOOKING" });
    await request(app).post("/api/v1/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId: event.body.data.id, numberOfTickets: 1 });
    const bookings = await request(app).get("/api/v1/admin/bookings?status=CONFIRMED")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(bookings.status).toBe(200);
    expect(bookings.body.data.items[0].user.email).toBe("user@example.test");
  });
});

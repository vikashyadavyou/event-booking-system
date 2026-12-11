import { BookingService } from "../../src/modules/bookings/booking.service";
import type { BookingRepository } from "../../src/modules/bookings/booking.repository";
import { ApiError } from "../../src/utils/ApiError";

const createRepository = (overrides: Partial<BookingRepository> = {}): BookingRepository => ({
  createForUser: jest.fn(),
  listForUser: jest.fn(),
  findForUserOrAdmin: jest.fn(),
  cancelForUser: jest.fn(),
  listAll: jest.fn(),
  ...overrides
});

describe("BookingService", () => {
  it("translates unavailable seat results into a conflict", async () => {
    const repository = createRepository({
      createForUser: jest.fn().mockResolvedValue({ kind: "insufficient-seats" })
    });
    const service = new BookingService(repository);

    await expect(service.createBooking("user-id", {
      eventId: "event-id",
      numberOfTickets: 2
    })).rejects.toMatchObject({
      statusCode: 409,
      code: "INSUFFICIENT_SEATS"
    } satisfies Partial<ApiError>);
  });

  it("rejects repeated cancellation", async () => {
    const repository = createRepository({
      cancelForUser: jest.fn().mockResolvedValue({ kind: "already-cancelled" })
    });
    const service = new BookingService(repository);

    await expect(service.cancelBooking("booking-id", "user-id")).rejects.toMatchObject({
      statusCode: 409,
      code: "BOOKING_ALREADY_CANCELLED"
    });
  });

  it("does not convert unexpected transactional failures into success-shaped responses", async () => {
    const databaseError = new Error("transaction connection failed");
    const repository = createRepository({
      createForUser: jest.fn().mockRejectedValue(databaseError)
    });
    const service = new BookingService(repository);

    await expect(service.createBooking("user-id", {
      eventId: "event-id",
      numberOfTickets: 1
    })).rejects.toBe(databaseError);
  });
});

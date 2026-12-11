import type { BookingRepository } from "./booking.repository";
import type {
  AdminBookingsQuery,
  CreateBookingInput,
  MyBookingsQuery
} from "./booking.validation";
import { ApiError } from "../../utils/ApiError";

export class BookingService {
  constructor(private readonly bookingRepository: BookingRepository) {}

  async createBooking(userId: string, input: CreateBookingInput) {
    const result = await this.bookingRepository.createForUser(userId, input);
    switch (result.kind) {
      case "created":
        return result.booking;
      case "event-not-found":
        throw new ApiError(404, "Event not found", "EVENT_NOT_FOUND");
      case "event-past":
        throw new ApiError(409, "Bookings are not available for past events", "EVENT_ALREADY_STARTED");
      case "insufficient-seats":
        throw new ApiError(409, "Not enough seats are available", "INSUFFICIENT_SEATS");
      case "duplicate":
        throw new ApiError(409, "An active booking for this event already exists", "ACTIVE_BOOKING_EXISTS");
    }
  }

  listMyBookings(userId: string, query: MyBookingsQuery) {
    return this.bookingRepository.listForUser(userId, query);
  }

  async getBooking(id: string, userId: string, isAdmin: boolean) {
    const booking = await this.bookingRepository.findForUserOrAdmin(id, userId, isAdmin);
    if (!booking) {
      throw new ApiError(404, "Booking not found", "BOOKING_NOT_FOUND");
    }
    return booking;
  }

  async cancelBooking(id: string, userId: string) {
    const result = await this.bookingRepository.cancelForUser(id, userId, new Date());
    switch (result.kind) {
      case "cancelled":
        return result.booking;
      case "not-found":
        throw new ApiError(404, "Booking not found", "BOOKING_NOT_FOUND");
      case "already-cancelled":
        throw new ApiError(409, "Booking has already been cancelled", "BOOKING_ALREADY_CANCELLED");
      case "event-started":
        throw new ApiError(409, "Bookings can only be cancelled before the event starts", "CANCELLATION_WINDOW_CLOSED");
    }
  }

  listAllBookings(query: AdminBookingsQuery) {
    return this.bookingRepository.listAll(query);
  }
}

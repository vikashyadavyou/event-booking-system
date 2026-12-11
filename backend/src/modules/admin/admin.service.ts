import type { BookingService } from "../bookings/booking.service";
import type { UserRepository } from "../users/user.repository";
import type { AdminUsersQuery } from "./admin.validation";

export class AdminService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly bookingService: BookingService
  ) {}

  listUsers(query: AdminUsersQuery) {
    return this.userRepository.list(query);
  }

  listBookings(query: Parameters<BookingService["listAllBookings"]>[0]) {
    return this.bookingService.listAllBookings(query);
  }
}

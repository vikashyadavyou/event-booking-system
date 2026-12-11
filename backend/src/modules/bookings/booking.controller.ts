import type { Request, Response } from "express";
import { ApiResponse } from "../../utils/ApiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { paginationMeta } from "../../utils/pagination";
import type { BookingService } from "./booking.service";
import type { AdminBookingsQuery, MyBookingsQuery } from "./booking.validation";
import { ApiError } from "../../utils/ApiError";

const authenticatedUserId = (req: Request): string => {
  if (!req.user) {
    throw new ApiError(401, "Authentication is required", "UNAUTHORIZED");
  }
  return req.user.id;
};

export const createBookingController = (service: BookingService) =>
  asyncHandler(async (req: Request, res: Response) => {
    const booking = await service.createBooking(authenticatedUserId(req), req.body);
    res.status(201).json(new ApiResponse("Booking created successfully", booking));
  });

export const listMyBookingsController = (service: BookingService) =>
  asyncHandler(async (req: Request, res: Response) => {
    const query = res.locals.validatedQuery as MyBookingsQuery;
    const result = await service.listMyBookings(authenticatedUserId(req), query);
    res.status(200).json(new ApiResponse("Bookings retrieved successfully", {
      items: result.items,
      pagination: paginationMeta(query.page, query.limit, result.total)
    }));
  });

export const getBookingController = (service: BookingService) =>
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user;
    if (!user) {
      throw new ApiError(401, "Authentication is required", "UNAUTHORIZED");
    }
    const params = res.locals.validatedParams as { id: string };
    const booking = await service.getBooking(params.id, user.id, user.role === "ADMIN");
    res.status(200).json(new ApiResponse("Booking retrieved successfully", booking));
  });

export const cancelBookingController = (service: BookingService) =>
  asyncHandler(async (req: Request, res: Response) => {
    const params = res.locals.validatedParams as { id: string };
    const booking = await service.cancelBooking(params.id, authenticatedUserId(req));
    res.status(200).json(new ApiResponse("Booking cancelled successfully", booking));
  });

export const listAdminBookingsController = (service: BookingService) =>
  asyncHandler(async (_req, res) => {
    const query = res.locals.validatedQuery as AdminBookingsQuery;
    const result = await service.listAllBookings(query);
    res.status(200).json(new ApiResponse("Bookings retrieved successfully", {
      items: result.items,
      pagination: paginationMeta(query.page, query.limit, result.total)
    }));
  });

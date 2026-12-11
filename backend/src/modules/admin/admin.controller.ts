import type { Request, Response } from "express";
import { ApiResponse } from "../../utils/ApiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { paginationMeta } from "../../utils/pagination";
import type { AdminService } from "./admin.service";
import type { AdminUsersQuery } from "./admin.validation";
import type { AdminBookingsQuery } from "../bookings/booking.validation";

export const listAdminUsersController = (service: AdminService) =>
  asyncHandler(async (_req: Request, res: Response) => {
    const query = res.locals.validatedQuery as AdminUsersQuery;
    const result = await service.listUsers(query);
    res.status(200).json(new ApiResponse("Users retrieved successfully", {
      items: result.items,
      pagination: paginationMeta(query.page, query.limit, result.total)
    }));
  });

export const listAdminBookingsController = (service: AdminService) =>
  asyncHandler(async (_req: Request, res: Response) => {
    const query = res.locals.validatedQuery as AdminBookingsQuery;
    const result = await service.listBookings(query);
    res.status(200).json(new ApiResponse("Bookings retrieved successfully", {
      items: result.items,
      pagination: paginationMeta(query.page, query.limit, result.total)
    }));
  });

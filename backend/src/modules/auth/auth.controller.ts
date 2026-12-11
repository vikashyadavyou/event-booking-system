import type { Request, Response } from "express";
import { ApiResponse } from "../../utils/ApiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import type { AuthService } from "./auth.service";

export const registerController = (authService: AuthService) =>
  asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    res.status(201).json(new ApiResponse("Account registered successfully", result));
  });

export const loginController = (authService: AuthService) =>
  asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    res.status(200).json(new ApiResponse("Login successful", result));
  });

export const currentUserController = (authService: AuthService) =>
  asyncHandler(async (req: Request, res: Response) => {
    const user = await authService.getCurrentUser(req.user!.id);
    res.status(200).json(new ApiResponse("Current user retrieved successfully", user));
  });

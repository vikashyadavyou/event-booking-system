import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { validateBody } from "../../middlewares/validate";
import { userLoginSchema, userRegistrationSchema } from "./auth.validation";
import type { AuthService } from "./auth.service";
import { currentUserController, loginController, registerController } from "./auth.controller";

export const createAuthRouter = (authService: AuthService): Router => {
  const router = Router();

  /**
   * @openapi
   * /api/v1/auth/register:
   *   post:
   *     tags: [Authentication]
   *     summary: Register a USER account
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/RegisterRequest'
   *     responses:
   *       201:
   *         description: Account created; includes safe user and bearer token
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       409: { description: Email is already registered }
   *       422: { description: Invalid request body }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.post("/register", validateBody(userRegistrationSchema), registerController(authService));

  /**
   * @openapi
   * /api/v1/auth/login:
   *   post:
   *     tags: [Authentication]
   *     summary: Exchange valid credentials for an access token
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/LoginRequest'
   *     responses:
   *       200:
   *         description: Login successful
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Invalid credentials }
   *       422: { description: Invalid request body }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.post("/login", validateBody(userLoginSchema), loginController(authService));

  /**
   * @openapi
   * /api/v1/auth/me:
   *   get:
   *     tags: [Authentication]
   *     summary: Get the authenticated user's profile
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Safe profile returned
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/ApiSuccess' }
   *       401: { description: Missing or invalid token }
   *       500: { $ref: '#/components/responses/ApiError' }
   */
  router.get("/me", authenticate, currentUserController(authService));
  return router;
};

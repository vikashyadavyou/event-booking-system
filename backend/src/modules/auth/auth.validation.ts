import { z } from "zod";

const passwordSchema = z.string()
  .min(8)
  .max(72)
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must not exceed 72 UTF-8 bytes");

export const userRegistrationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().trim().toLowerCase(),
  password: passwordSchema
});

export const userLoginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(72)
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must not exceed 72 UTF-8 bytes")
});

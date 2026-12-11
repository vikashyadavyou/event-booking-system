import { z } from "zod";
import { paginationSchema } from "../../utils/pagination";

export const adminUsersQuerySchema = paginationSchema.extend({
  role: z.enum(["USER", "ADMIN"]).optional(),
  search: z.string().trim().min(1).max(100).optional()
});

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;

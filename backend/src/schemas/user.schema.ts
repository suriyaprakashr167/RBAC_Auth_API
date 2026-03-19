import { z } from 'zod';

export const updateRoleSchema = z.object({
  role: z.enum(['ADMIN', 'MODERATOR', 'USER'], {
    errorMap: () => ({ message: 'Role must be ADMIN, MODERATOR, or USER' }),
  }),
});

export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;

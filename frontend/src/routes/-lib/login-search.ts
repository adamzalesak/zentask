import {z} from 'zod';
import {safeRedirect} from './safe-redirect';

/**
 * `/login` search params (ADR 0017). `redirect` is reduced to an in-app path; anything
 * that is not a string is dropped rather than failing the route.
 */
export const loginSearchSchema = z.object({
  redirect: z.string().transform(safeRedirect).optional().catch(undefined),
});

export type LoginSearch = z.infer<typeof loginSearchSchema>;

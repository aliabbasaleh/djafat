import { api } from './api';
import type { Person } from './orders';

/**
 * FEAT-034 (SPEC-034-03, SPEC-034-05 R3): a person's name and number for the console — an order's
 * customer and courier, a courier in « Livreurs » (`GET /admin/users/:id`). `null` when unreadable:
 * the caller shows its fallback (« — », « Livreur 54ca897d »).
 */
export async function readPerson(userId: string | null): Promise<Person | null> {
  if (!userId) return null;
  try {
    const user = await api.admin.users.get(userId);
    return { fullName: user.fullName, phone: user.phone };
  } catch {
    return null;
  }
}

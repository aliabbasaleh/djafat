import { fireEvent, screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** The fields of « Vous » (FEAT-020, FEAT-022), as a person types them. */
export const field = {
  name: () => screen.getByRole('textbox', { name: 'Nom complet' }),
  phone: () => screen.getByRole('textbox', { name: /Numéro de téléphone/ }),
  email: () => screen.getByRole('textbox', { name: /^E-mail/ }),
  password: () => screen.getByLabelText(/^Mot de passe/),
  confirm: () => screen.getByLabelText('Confirmer le mot de passe'),
};

type AccountValues = Partial<Record<'name' | 'phone' | 'email' | 'password' | 'confirm', string>>;

const ACCOUNT = {
  name: 'Abakar Mahamat',
  phone: '66123456',
  email: 'abakar@gmail.com',
  password: 'Moursal-2026!',
};

/** A right account: Abakar Mahamat, 66 12 34 56, abakar@gmail.com, « Moursal-2026! ». */
export async function fillAccount(user: UserEvent, values: AccountValues = {}): Promise<void> {
  const v = { ...ACCOUNT, ...values };
  await user.type(field.name(), v.name);
  await user.type(field.phone(), v.phone);
  await user.type(field.email(), v.email);
  await user.type(field.password(), v.password);
  await user.type(field.confirm(), v.confirm ?? v.password);
}

/**
 * The same account, each field set in one change — for the tests where « Vous » is only the way to
 * the next step, not what they check (audit TEST-10, F-70, FEAT-045-Q23). Typed key by key, its 64
 * keys took up to 4.2 s of vitest's 5 s on GitHub's Windows machines. The tests of the typing itself
 * (Steps.spec.tsx, Errors.spec.tsx) keep `fillAccount`.
 */
export function setAccount(values: AccountValues = {}): void {
  const v = { ...ACCOUNT, ...values };
  fireEvent.change(field.name(), { target: { value: v.name } });
  fireEvent.change(field.phone(), { target: { value: v.phone } });
  fireEvent.change(field.email(), { target: { value: v.email } });
  fireEvent.change(field.password(), { target: { value: v.password } });
  fireEvent.change(field.confirm(), { target: { value: v.confirm ?? v.password } });
}

/** What `verifyRegistration` answers for a customer with a Chad number. */
export const SIGNED_IN = {
  access: 'access-token',
  refresh: 'refresh-token',
  user: { id: 'u-1', phone: '+23566123456', fullName: 'Abakar Mahamat', roles: ['customer'] },
};

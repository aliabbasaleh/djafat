import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** The fields of « Vous » (FEAT-020, FEAT-022), as a person types them. */
export const field = {
  name: () => screen.getByRole('textbox', { name: 'Nom complet' }),
  phone: () => screen.getByRole('textbox', { name: /Numéro de téléphone/ }),
  email: () => screen.getByRole('textbox', { name: /^E-mail/ }),
  password: () => screen.getByLabelText(/^Mot de passe/),
  confirm: () => screen.getByLabelText('Confirmer le mot de passe'),
};

/** A right account: Abakar Mahamat, 66 12 34 56, abakar@gmail.com, « Moursal-2026! ». */
export async function fillAccount(
  user: UserEvent,
  values: Partial<Record<'name' | 'phone' | 'email' | 'password' | 'confirm', string>> = {},
): Promise<void> {
  const v = {
    name: 'Abakar Mahamat',
    phone: '66123456',
    email: 'abakar@gmail.com',
    password: 'Moursal-2026!',
    ...values,
  };
  await user.type(field.name(), v.name);
  await user.type(field.phone(), v.phone);
  await user.type(field.email(), v.email);
  await user.type(field.password(), v.password);
  await user.type(field.confirm(), v.confirm ?? v.password);
}

/** What `verifyRegistration` answers for a customer with a Chad number. */
export const SIGNED_IN = {
  access: 'access-token',
  refresh: 'refresh-token',
  user: { id: 'u-1', phone: '+23566123456', fullName: 'Abakar Mahamat', roles: ['customer'] },
};

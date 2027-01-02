// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// FEAT-030 — docs/features/FEAT-030-parametres-admin (SPEC-030-04). Fictitious numbers.
const fake = vi.hoisted(() => {
  process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] = '+23566000000';
  process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'] = '+23530000000';
  return { get: vi.fn() };
});
vi.mock('@/lib/api', () => ({ api: { contacts: { get: fake.get } } }));

import { ContactWays } from './ContactWays';

const hrefs = () => screen.getAllByRole('link').map((link) => link.getAttribute('href'));

describe('SPEC-030-04 — « Contact » montre les contacts enregistrés', () => {
  it('SPEC-030-04-SC04 — ceux de la construction d’abord, puis les enregistrés', async () => {
    fake.get.mockResolvedValue({
      whatsappOrderNumber: '+23560000001',
      callNumber: null,
      supportEmail: 'aide@djafat.test',
    });
    render(<ContactWays />);
    expect(hrefs()).toContain('https://wa.me/23566000000');

    expect(await screen.findByRole('link', { name: 'aide@djafat.test' })).toBeTruthy();
    expect(hrefs()).toEqual([
      'tel:+23530000000',
      'tel:+23560000001',
      'https://wa.me/23560000001',
      'mailto:aide@djafat.test',
    ]);
  });
});

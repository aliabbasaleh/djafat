// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WHATSAPP_TEXT, type WhatsappCode } from '@djafat/sdk';
import { Icon, type IconName } from '@djafat/ui';
import { WhatsappStep } from './WhatsappStep';

/** FEAT-042 (SPEC-042-04-SC02): the WhatsApp step draws its icons — no emoji from the SDK. */

const fake = vi.hoisted(() => ({ whatsappStatus: vi.fn() }));
vi.mock('@/lib/api', () => ({ api: { auth: { whatsappStatus: fake.whatsappStatus } } }));

const EMOJI = /\p{Extended_Pictographic}/u;
const CODE: WhatsappCode = {
  token: 't-1',
  code: '482913',
  text: 'DJAFAT 482913',
  link: 'https://wa.me/23566000000?text=DJAFAT%20482913',
  number: '+23566000000',
  expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
};

/** The kit's drawing of `name`, to compare with what the step shows. */
function drawing(name: IconName): string {
  const holder = document.createElement('div');
  holder.innerHTML = renderToStaticMarkup(<Icon name={name} />);
  return holder.querySelector('svg')?.innerHTML ?? '';
}

/** The page comes back to the front: the wait asks at once. */
async function poke(): Promise<void> {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();
  });
}

beforeEach(() => fake.whatsappStatus.mockReset());

describe('WhatsappStep — des icônes dessinées (FEAT-042)', () => {
  it('SPEC-042-04-SC02 — en attente du message : le sablier et le triangle, aucun émoji', async () => {
    const { container } = render(
      <WhatsappStep purpose="login" start={() => Promise.resolve(CODE)} onBack={() => {}} />,
    );
    await screen.findByRole('link', { name: WHATSAPP_TEXT.open });
    expect(container.textContent).not.toMatch(EMOJI);
    expect(screen.getByRole('status').querySelector('svg')?.innerHTML).toBe(drawing('hourglass'));
    expect(screen.getByText(WHATSAPP_TEXT.warning).querySelector('svg')?.innerHTML).toBe(
      drawing('triangle-alert'),
    );
  });

  it('SPEC-042-04-SC02 — le code a expiré : le triangle, aucun émoji', async () => {
    fake.whatsappStatus.mockResolvedValue({ status: 'expired' });
    const { container } = render(
      <WhatsappStep purpose="login" start={() => Promise.resolve(CODE)} onBack={() => {}} />,
    );
    await screen.findByRole('link', { name: WHATSAPP_TEXT.open });
    await poke();
    expect(fake.whatsappStatus).toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: WHATSAPP_TEXT.open })).toBeNull();
    expect(container.textContent).not.toMatch(EMOJI);
    expect(screen.getByRole('status').querySelector('svg')?.innerHTML).toBe(
      drawing('triangle-alert'),
    );
  });

  it('SPEC-042-04-SC02 — le numéro est confirmé : la coche, aucun émoji', async () => {
    fake.whatsappStatus.mockResolvedValue({ status: 'confirmed' });
    const { container } = render(
      <WhatsappStep
        purpose="confirm"
        start={() => Promise.resolve(CODE)}
        confirmedContinue
        onBack={() => {}}
      />,
    );
    await screen.findByRole('link', { name: WHATSAPP_TEXT.open });
    await poke();
    expect(await screen.findByRole('button', { name: WHATSAPP_TEXT.continue })).toBeInTheDocument();
    expect(container.textContent).not.toMatch(EMOJI);
    expect(screen.getByRole('status').querySelector('svg')?.innerHTML).toBe(
      drawing('circle-check'),
    );
  });
});

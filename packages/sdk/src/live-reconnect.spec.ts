import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { liveReconnect } from './live-reconnect.js';

function setup(renewed: string | null = 'acc-2') {
  const app = {
    renew: vi.fn(async (): Promise<string | null> => renewed),
    signedIn: vi.fn(() => true),
    connect: vi.fn(),
  };
  return { app, live: liveReconnect(app) };
}
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('liveReconnect — le direct refusé par le serveur (FE-19)', () => {
  it('renouvelle la session puis se reconnecte, tout de suite la première fois', async () => {
    const { app, live } = setup();
    live.refused();
    await pass(0);
    expect(app.renew).toHaveBeenCalledTimes(1);
    expect(app.connect).toHaveBeenCalledTimes(1);
  });

  it('refusé encore : pas plus d’une fois par minute, mais jamais abandonné', async () => {
    const { app, live } = setup();
    live.refused();
    await pass(0);
    live.refused();
    live.refused();
    await pass(59_000);
    expect(app.connect).toHaveBeenCalledTimes(1);
    await pass(1_000);
    expect(app.renew).toHaveBeenCalledTimes(2);
    expect(app.connect).toHaveBeenCalledTimes(2);
  });

  it('sans réseau au réveil : la session n’est pas renouvelée, l’essai suivant vient une minute après', async () => {
    const { app, live } = setup();
    app.renew.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('network'));
    live.refused();
    await pass(0);
    expect(app.connect).not.toHaveBeenCalled();
    await pass(60_000);
    expect(app.connect).not.toHaveBeenCalled();
    await pass(60_000);
    expect(app.renew).toHaveBeenCalledTimes(3);
    expect(app.connect).toHaveBeenCalledTimes(1);
  });

  it('la session finie (déconnecté) : plus aucun essai', async () => {
    const { app, live } = setup(null);
    app.signedIn.mockReturnValue(false);
    live.refused();
    await pass(10 * 60_000);
    expect(app.renew).toHaveBeenCalledTimes(1);
    expect(app.connect).not.toHaveBeenCalled();
  });

  it('la page quittée : ni l’essai prévu, ni la connexion d’un renouvellement en cours', async () => {
    const waiting = setup();
    waiting.live.refused();
    waiting.live.stop();
    await pass(60_000);
    expect(waiting.app.renew).not.toHaveBeenCalled();

    const renewing = setup();
    let answer: (token: string) => void = () => undefined;
    renewing.app.renew.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    renewing.live.refused();
    await pass(0);
    renewing.live.stop();
    answer('acc-2');
    await pass(0);
    expect(renewing.app.connect).not.toHaveBeenCalled();
  });
});

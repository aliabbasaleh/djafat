// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useRoomRealtime, type RealtimeChange } from './realtime';

/**
 * FEAT-042 (review #1): the live socket is loaded only by a page that follows a room — the site's
 * bar is on every page, socket.io (≈ 13 KiB compressed) must not be. And what a signal means: a
 * (re)connection, or an event in the room.
 */

const fake = vi.hoisted(() => {
  const handlers = new Map<string, (...args: unknown[]) => void>();
  let any: ((...args: unknown[]) => void) | null = null;
  const socket = {
    on: (event: string, fn: (...args: unknown[]) => void) => handlers.set(event, fn),
    onAny: (fn: (...args: unknown[]) => void) => {
      any = fn;
    },
    emit: vi.fn(),
    off: vi.fn(),
    disconnect: vi.fn(),
    connect: vi.fn(),
  };
  return {
    handlers,
    socket,
    fire: (event: string) => handlers.get(event)?.(),
    fireAny: () => any?.('order.status_changed', {}),
    io: vi.fn(() => socket),
  };
});
vi.mock('socket.io-client', () => ({ io: fake.io }));
vi.mock('./api', () => ({ api: { renewSession: vi.fn() } }));
vi.mock('./auth-storage', () => ({ getAccessToken: () => 'access-token' }));

function Probe(props: {
  readonly room: string | null;
  readonly onChange: (change: RealtimeChange) => void;
}) {
  return <p>{useRoomRealtime(props.room, props.onChange)}</p>;
}

beforeEach(() => {
  fake.io.mockClear();
  fake.socket.emit.mockClear();
  fake.socket.disconnect.mockClear();
  fake.handlers.clear();
});

describe('useRoomRealtime — le direct, chargé à la demande (FEAT-042)', () => {
  it('revue FEAT-042 n° 1 — socket.io n’est pas importé d’avance : seulement à l’ouverture d’un canal', () => {
    const source = readFileSync(join(process.cwd(), 'src', 'lib', 'realtime.ts'), 'utf8');
    expect(source).not.toMatch(/^import\s+(?!type\b)[^;]*from\s+'socket\.io-client'/m);
    expect(source).toMatch(/import\('socket\.io-client'\)/);
  });

  it('SPEC-042-02-SC05 — sans canal, aucun socket', async () => {
    render(<Probe room={null} onChange={vi.fn()} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fake.io).not.toHaveBeenCalled();
  });

  it('SPEC-042-02-SC07 — un canal : la connexion dit « connect », un événement dit « event »', async () => {
    const onChange = vi.fn();
    const { unmount } = render(<Probe room="order:o-1" onChange={onChange} />);
    await waitFor(() => expect(fake.io).toHaveBeenCalledTimes(1));
    fake.fire('connect');
    expect(fake.socket.emit).toHaveBeenCalledWith('subscribe', { room: 'order:o-1' });
    expect(onChange).toHaveBeenLastCalledWith('connect');
    fake.fireAny();
    expect(onChange).toHaveBeenLastCalledWith('event');
    unmount();
    expect(fake.socket.disconnect).toHaveBeenCalled();
  });

  it('un canal quitté avant le chargement de socket.io n’ouvre rien', async () => {
    const { unmount } = render(<Probe room="order:o-1" onChange={vi.fn()} />);
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fake.io).not.toHaveBeenCalled();
  });
});

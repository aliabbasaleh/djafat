import { describe, expect, it } from 'vitest';
import { newFileKey, parseFileKey } from './file-keys';

describe('file-keys — pdf support (FEAT-030.B)', () => {
  it('newFileKey() accepts "pdf" and produces a key with that extension', () => {
    const key = newFileKey('private', 'pdf');
    expect(key).toMatch(/^private-[0-9a-f-]{36}\.pdf$/);
  });

  it('parseFileKey() round-trips a pdf key', () => {
    const key = newFileKey('private', 'pdf');
    expect(parseFileKey(key)).toEqual({ family: 'private', type: 'pdf' });
  });

  it('parseFileKey() still rejects a key with an unknown extension', () => {
    expect(parseFileKey('private-11111111-1111-1111-1111-111111111111.exe')).toBeNull();
  });

  it('existing photo extensions still round-trip (no regression)', () => {
    for (const type of ['jpg', 'png', 'webp'] as const) {
      const key = newFileKey('public', type);
      expect(parseFileKey(key)).toEqual({ family: 'public', type });
    }
  });
});

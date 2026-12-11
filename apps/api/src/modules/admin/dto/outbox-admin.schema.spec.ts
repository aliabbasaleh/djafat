import { describe, expect, it } from 'vitest';
import { StuckOutboxQuerySchema } from './outbox-admin.schema';

describe('StuckOutboxQuerySchema', () => {
  it('defaults to page 1, limit 20 when nothing is sent', () => {
    expect(StuckOutboxQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it('coerces query-string numbers', () => {
    expect(StuckOutboxQuerySchema.parse({ page: '3', limit: '50' })).toEqual({
      page: 3,
      limit: 50,
    });
  });

  it('rejects a limit over 100', () => {
    expect(() => StuckOutboxQuerySchema.parse({ limit: 101 })).toThrow();
  });

  it('rejects a page under 1', () => {
    expect(() => StuckOutboxQuerySchema.parse({ page: 0 })).toThrow();
  });
});

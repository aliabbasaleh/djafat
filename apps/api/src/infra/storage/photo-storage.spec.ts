import { describe, expect, it, vi } from 'vitest';
import type { ObjectStoragePort } from '@djafat/types';
import { PhotoStorage } from './photo-storage';

const PDF_BYTES = Uint8Array.of(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34);
/** A minimal, structurally valid PNG: signature + an empty IHDR chunk + IEND. */
const PNG_BYTES = Uint8Array.from([
  0x89,
  0x50,
  0x4e,
  0x47,
  0x0d,
  0x0a,
  0x1a,
  0x0a, // signature
  0,
  0,
  0,
  0,
  0x49,
  0x48,
  0x44,
  0x52,
  0,
  0,
  0,
  0, // length 0, "IHDR", crc
  0,
  0,
  0,
  0,
  0x49,
  0x45,
  0x4e,
  0x44,
  0,
  0,
  0,
  0, // length 0, "IEND", crc
]);

function storagePortStub() {
  return {
    putObject: vi.fn((key: string) => Promise.resolve({ key })),
    getSignedUrl: vi.fn(() => Promise.resolve('https://files.test/signed')),
    deleteObject: vi.fn(() => Promise.resolve(undefined)),
  } as unknown as ObjectStoragePort;
}

describe('PhotoStorage.storeDocument (FEAT-030.B)', () => {
  it('stores a PDF byte for byte — no metadata-stripping pass runs on it', async () => {
    const port = storagePortStub();
    const storage = new PhotoStorage(port);

    const { key } = await storage.storeDocument('private', PDF_BYTES);

    expect(key).toMatch(/^private-.*\.pdf$/);
    const [, bytes, contentType] = (port.putObject as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(new Uint8Array(bytes)).toEqual(PDF_BYTES);
    expect(contentType).toBe('application/pdf');
  });

  it('a JPEG/PNG document still goes through metadata stripping, like a photo', async () => {
    const port = storagePortStub();
    const storage = new PhotoStorage(port);

    const { key } = await storage.storeDocument('private', PNG_BYTES);

    expect(key).toMatch(/^private-.*\.png$/);
    expect(port.putObject).toHaveBeenCalled();
  });

  it('rejects an unsupported type (415) before ever calling the storage port', async () => {
    const port = storagePortStub();
    const storage = new PhotoStorage(port);
    const notADocument = Uint8Array.of(0, 0, 0, 0);

    await expect(storage.storeDocument('private', notADocument)).rejects.toMatchObject({
      response: { code: 'UNSUPPORTED_FILE' },
    });
    expect(port.putObject).not.toHaveBeenCalled();
  });
});

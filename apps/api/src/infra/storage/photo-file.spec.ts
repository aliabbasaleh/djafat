import { describe, expect, it } from 'vitest';
import {
  MAX_PHOTO_BYTES,
  assertCompanyDocument,
  sniffDocumentType,
  sniffPdfType,
} from './photo-file';

const PDF_BYTES = Uint8Array.of(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34); // "%PDF-1.4"
const JPEG_BYTES = Uint8Array.of(0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0);
const PNG_BYTES = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
const WEBP_BYTES = Uint8Array.from(
  Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]),
);

describe('sniffPdfType (FEAT-030.B)', () => {
  it('recognises the "%PDF" signature', () => {
    expect(sniffPdfType(PDF_BYTES)).toBe('pdf');
  });

  it('rejects anything else, including a JPEG', () => {
    expect(sniffPdfType(JPEG_BYTES)).toBeNull();
  });

  it('rejects a buffer shorter than the signature', () => {
    expect(sniffPdfType(Uint8Array.of(0x25, 0x50))).toBeNull();
  });
});

describe('sniffDocumentType (FEAT-030.B, SPEC-030-02 R8)', () => {
  it('accepts a PDF', () => {
    expect(sniffDocumentType(PDF_BYTES)).toBe('pdf');
  });

  it('accepts a JPEG', () => {
    expect(sniffDocumentType(JPEG_BYTES)).toBe('jpg');
  });

  it('accepts a PNG', () => {
    expect(sniffDocumentType(PNG_BYTES)).toBe('png');
  });

  it('rejects WebP — company documents never accept it, unlike a photo', () => {
    expect(sniffDocumentType(WEBP_BYTES)).toBeNull();
  });

  it('rejects an unrelated file (e.g. a Word document, which has no recognised signature)', () => {
    expect(sniffDocumentType(Uint8Array.of(0, 0, 0, 0))).toBeNull();
  });
});

describe('assertCompanyDocument (FEAT-030.B, SPEC-030-02 R8)', () => {
  it('returns the type for a valid PDF', () => {
    expect(assertCompanyDocument(PDF_BYTES)).toBe('pdf');
  });

  it('returns the type for a valid JPEG/PNG', () => {
    expect(assertCompanyDocument(JPEG_BYTES)).toBe('jpg');
    expect(assertCompanyDocument(PNG_BYTES)).toBe('png');
  });

  it('413 FILE_TOO_LARGE above 5 MB, checked before sniffing the type', () => {
    const big = new Uint8Array(MAX_PHOTO_BYTES + 1);
    big.set(PDF_BYTES);
    expect(() => assertCompanyDocument(big)).toThrow(
      expect.objectContaining({ getStatus: expect.any(Function) }),
    );
    try {
      assertCompanyDocument(big);
    } catch (err) {
      expect((err as { getStatus(): number }).getStatus()).toBe(413);
    }
  });

  it('415 UNSUPPORTED_FILE for WebP (accepted for a photo, refused for a document)', () => {
    try {
      assertCompanyDocument(WEBP_BYTES);
      expect.unreachable();
    } catch (err) {
      expect((err as { getStatus(): number }).getStatus()).toBe(415);
    }
  });
});

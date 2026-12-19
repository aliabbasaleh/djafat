import { describe, expect, it, vi } from 'vitest';
import 'reflect-metadata';
import { REQUIRED_ROLES_KEY, REQUIRE_STEP_UP_KEY } from '../auth/decorators';
import { AdminSettingsController } from './admin-settings.controller';
import type { AdminSettingsService } from './admin-settings.service';

describe('AdminSettingsController — company documents (FEAT-030.B)', () => {
  it('POST company/documents/:kind requires admin/super_admin AND step-up — money/legal documents, not a casual edit', () => {
    const handler = AdminSettingsController.prototype.uploadCompanyDocument;
    expect([...Reflect.getMetadata(REQUIRED_ROLES_KEY, handler)].sort()).toEqual([
      'admin',
      'super_admin',
    ]);
    expect(Reflect.getMetadata(REQUIRE_STEP_UP_KEY, handler)).toBeTruthy();
  });

  it('GET company/documents/:kind requires admin/super_admin, no step-up for a read-only link', () => {
    const handler = AdminSettingsController.prototype.companyDocumentLink;
    expect([...Reflect.getMetadata(REQUIRED_ROLES_KEY, handler)].sort()).toEqual([
      'admin',
      'super_admin',
    ]);
    expect(Reflect.getMetadata(REQUIRE_STEP_UP_KEY, handler)).toBeFalsy();
  });

  it('companyDocumentLink() delegates straight to the service', async () => {
    const settings = {
      companyDocumentLink: vi
        .fn()
        .mockResolvedValue({ url: 'https://files.test/x', expiresInSeconds: 300 }),
    } as unknown as AdminSettingsService;
    const controller = new AdminSettingsController(settings);

    const result = await controller.companyDocumentLink('nif');

    expect(settings.companyDocumentLink).toHaveBeenCalledWith('nif');
    expect(result).toEqual({ url: 'https://files.test/x', expiresInSeconds: 300 });
  });
});

import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AuthenticatedActor } from '@djafat/types';
import { ZodValidationPipe } from '../../common/validation/zod-validation.pipe';
import { CurrentActor } from '../auth/current-actor.decorator';
import { RequireAuth, RequireRole, RequireStepUp } from '../auth/decorators';
import { PlatformService } from '../platform/platform.service';
import { AdminSettingsService } from './admin-settings.service';
import { CompanySettingsInputSchema, type CompanySettingsInput } from './dto/admin-settings.schema';

/**
 * FEAT-030 (SPEC-030-03): the admin « Paramètres » page. Only `company`
 * (FEAT-030.A) has real storage and a write route today — `mobileMoney`,
 * `orderRules` and `contacts` are honest placeholders in `GET /admin/settings`
 * until FEAT-030.{D,C} give them their own routes. `orderRules` already
 * reflects the real `platform_settings` values (read-only reuse of
 * `PlatformService`, zero new risk) so the page shows the truth meanwhile.
 */
@ApiTags('admin-settings')
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(
    private readonly settings: AdminSettingsService,
    private readonly platform: PlatformService,
  ) {}

  @Get()
  @RequireAuth()
  @RequireRole('admin', 'super_admin')
  async get(@CurrentActor() _actor: AuthenticatedActor) {
    const [company, companyChange, codCaps, unpaidOrderTtlSeconds] = await Promise.all([
      this.settings.getCompany(),
      this.settings.getCompanyLastChange(),
      this.platform.getCodCapsMinor(),
      this.platform.getUnpaidOrderTtlSeconds(),
    ]);
    return {
      // FEAT-030.D: no provider registered for live editing yet.
      mobileMoney: [],
      company,
      orderRules: {
        codCapsMinor: {
          t1: codCaps.T1.toString(),
          t2: codCaps.T2.toString(),
          t3: codCaps.T3.toString(),
        },
        unpaidOrderTtlSeconds,
      },
      // FEAT-030 (not yet phased): no storage decided yet.
      contacts: { whatsappOrderNumber: null, callNumber: null, supportEmail: null },
      lastChanges: { ...(companyChange ? { company: companyChange } : {}) },
    };
  }

  @Put('company')
  @RequireAuth()
  @RequireStepUp()
  @RequireRole('admin', 'super_admin')
  async updateCompany(
    @CurrentActor() actor: AuthenticatedActor,
    @Body(new ZodValidationPipe(CompanySettingsInputSchema)) body: CompanySettingsInput,
  ) {
    await this.settings.updateCompany(actor.userId, body);
    return this.get(actor);
  }
}

import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AuthenticatedActor } from '@djafat/types';
import { ZodValidationPipe } from '../../common/validation/zod-validation.pipe';
import { CurrentActor } from '../auth/current-actor.decorator';
import { RequireAuth, RequireRole, RequireStepUp } from '../auth/decorators';
import { AdminSettingsService } from './admin-settings.service';
import {
  CompanySettingsInputSchema,
  ContactSettingsInputSchema,
  OrderRulesInputSchema,
  type CompanySettingsInput,
  type ContactSettingsInput,
  type OrderRulesInput,
} from './dto/admin-settings.schema';

/**
 * FEAT-030 (SPEC-030-03): the admin « Paramètres » page. `company`
 * (FEAT-030.A), `orderRules` (FEAT-030.C) and `contacts` (SPEC-030-04) have
 * real storage and a write route — `mobileMoney` is an honest placeholder in
 * `GET /admin/settings` until FEAT-030.D gives it its own route.
 */
@ApiTags('admin-settings')
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly settings: AdminSettingsService) {}

  @Get()
  @RequireAuth()
  @RequireRole('admin', 'super_admin')
  async get(@CurrentActor() _actor: AuthenticatedActor) {
    const [company, companyChange, orderRules, contacts, contactsChange] = await Promise.all([
      this.settings.getCompany(),
      this.settings.getCompanyLastChange(),
      this.settings.getOrderRules(),
      this.settings.getContacts(),
      this.settings.getContactsLastChange(),
    ]);
    return {
      // FEAT-030.D: no provider registered for live editing yet.
      mobileMoney: [],
      company,
      orderRules,
      contacts,
      lastChanges: {
        ...(companyChange ? { company: companyChange } : {}),
        ...(contactsChange ? { contacts: contactsChange } : {}),
      },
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

  /** FEAT-030.C: COD caps + unpaid-order TTL — money and order-consistency rules, so step-up is required. */
  @Put('order-rules')
  @RequireAuth()
  @RequireStepUp()
  @RequireRole('admin', 'super_admin')
  async updateOrderRules(
    @CurrentActor() actor: AuthenticatedActor,
    @Body(new ZodValidationPipe(OrderRulesInputSchema)) body: OrderRulesInput,
  ) {
    await this.settings.updateOrderRules(actor.userId, body);
    return this.get(actor);
  }

  /** SPEC-030-04 R1: every customer, courier and restaurant sees these — step-up, like the others. */
  @Put('contacts')
  @RequireAuth()
  @RequireStepUp()
  @RequireRole('admin', 'super_admin')
  async updateContacts(
    @CurrentActor() actor: AuthenticatedActor,
    @Body(new ZodValidationPipe(ContactSettingsInputSchema)) body: ContactSettingsInput,
  ) {
    await this.settings.updateContacts(actor.userId, body);
    return this.get(actor);
  }
}

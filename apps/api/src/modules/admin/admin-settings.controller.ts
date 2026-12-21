import { Body, Controller, Get, HttpCode, Param, Post, Put, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import type { AuthenticatedActor } from '@djafat/types';
import { ZodValidationPipe } from '../../common/validation/zod-validation.pipe';
import { uploadedPhoto } from '../../infra/storage/photo-upload';
import { CurrentActor } from '../auth/current-actor.decorator';
import { RequireAuth, RequireRole, RequireStepUp } from '../auth/decorators';
import { AdminSettingsService } from './admin-settings.service';
import {
  CompanyDocumentKindSchema,
  CompanySettingsInputSchema,
  OrderRulesInputSchema,
  type CompanyDocumentKind,
  type CompanySettingsInput,
  type OrderRulesInput,
} from './dto/admin-settings.schema';

/**
 * FEAT-030 (SPEC-030-03): the admin « Paramètres » page. `company`
 * (FEAT-030.A), `orderRules` (FEAT-030.C) and the company's RCCM/NIF
 * documents (FEAT-030.B) have real storage and a write route — `mobileMoney`
 * and `contacts` are honest placeholders in `GET /admin/settings` until
 * FEAT-030.D gives them their own route.
 */
@ApiTags('admin-settings')
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly settings: AdminSettingsService) {}

  @Get()
  @RequireAuth()
  @RequireRole('admin', 'super_admin')
  async get(@CurrentActor() _actor: AuthenticatedActor) {
    const [company, companyChange, orderRules] = await Promise.all([
      this.settings.getCompany(),
      this.settings.getCompanyLastChange(),
      this.settings.getOrderRules(),
    ]);
    return {
      // FEAT-030.D: no provider registered for live editing yet.
      mobileMoney: [],
      company,
      orderRules,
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

  /**
   * FEAT-030.B (SPEC-030-02 R8): the RCCM or NIF certificate as the request's
   * body — `application/pdf`, `image/jpeg` or `image/png`, 5 MB at most. Same
   * body-as-upload convention as the restaurant/courier papers routes.
   */
  @Post('company/documents/:kind')
  @HttpCode(200)
  @RequireAuth()
  @RequireStepUp()
  @RequireRole('admin', 'super_admin')
  async uploadCompanyDocument(
    @CurrentActor() actor: AuthenticatedActor,
    @Param('kind', new ZodValidationPipe(CompanyDocumentKindSchema)) kind: CompanyDocumentKind,
    @Req() req: FastifyRequest,
  ) {
    await this.settings.uploadCompanyDocument(actor.userId, kind, uploadedPhoto(req));
    return this.get(actor);
  }

  /** FEAT-030.B (SPEC-030-02 R3): a 5-minute link to the stored RCCM/NIF certificate. */
  @Get('company/documents/:kind')
  @RequireAuth()
  @RequireRole('admin', 'super_admin')
  companyDocumentLink(
    @Param('kind', new ZodValidationPipe(CompanyDocumentKindSchema)) kind: CompanyDocumentKind,
  ) {
    return this.settings.companyDocumentLink(kind);
  }
}

import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PlatformService, type SupportContacts } from './platform.service';

@ApiTags('config')
@Controller('config')
export class ConfigPublicController {
  constructor(private readonly platform: PlatformService) {}

  /** Bootstrap payload for every client (country, currency, timezone, flags, TTL). */
  @Get('public')
  getPublic(@Query('cityId') citySlug?: string) {
    return this.platform.getPublicConfig(citySlug);
  }

  /** FEAT-030 (SPEC-030-04 R2): DJAFAT's contacts, read by every app without an account. */
  @Get('contacts')
  getContacts(): Promise<SupportContacts> {
    return this.platform.getSupportContacts();
  }
}

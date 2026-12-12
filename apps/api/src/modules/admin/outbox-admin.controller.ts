import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodValidationPipe } from '../../common/validation/zod-validation.pipe';
import { RequireAuth, RequireRole } from '../auth/decorators';
import { OutboxService } from '../../infra/outbox/outbox.service';
import { StuckOutboxQuerySchema, type StuckOutboxQueryInput } from './dto/outbox-admin.schema';

/**
 * Admin observability for `outbox-relay`'s own DLQ-like state (docs/27 §2):
 * a row that exhausted its 10 automatic retries moves to `failed` but is
 * STILL retried every 5 minutes, by design — nothing ever silently drops a
 * domain event. The gap this closes: until now nobody could SEE a row stuck
 * there without a direct SQL query. Read-only: it changes nothing about the
 * retry behaviour, it only surfaces it.
 */
@ApiTags('admin-outbox')
@Controller('admin/outbox')
export class OutboxAdminController {
  constructor(private readonly outbox: OutboxService) {}

  @Get('stuck')
  @RequireAuth()
  @RequireRole('admin', 'super_admin')
  async listStuck(
    @Query(new ZodValidationPipe(StuckOutboxQuerySchema)) query: StuckOutboxQueryInput,
  ) {
    const { rows, total } = await this.outbox.listStuck(query.page, query.limit);
    return { rows, total, page: query.page, limit: query.limit };
  }
}

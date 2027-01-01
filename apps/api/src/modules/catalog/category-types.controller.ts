import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AuthenticatedActor } from '@djafat/types';
import { ZodValidationPipe } from '../../common/validation/zod-validation.pipe';
import { CurrentActor } from '../auth/current-actor.decorator';
import { RequireAuth, RequireRole } from '../auth/decorators';
import { CategoryTypesService } from './category-types.service';
import {
  CategoryKeySchema,
  CreateCategoryTypeSchema,
  UpdateCategoryTypeSchema,
  type CreateCategoryTypeInput,
  type UpdateCategoryTypeInput,
} from './dto/category-type.schema';

/** FEAT-052 (SPEC-052-01 R2): the categories a dish can take — public, like the whole catalogue. */
@ApiTags('catalog')
@Controller('category-types')
export class CategoryTypesController {
  constructor(private readonly types: CategoryTypesService) {}

  @Get()
  async list() {
    return { categories: await this.types.listActive() };
  }
}

/** FEAT-052 (SPEC-052-01 R6): « Catégories » of the admin console. Admin roles only; never a delete. */
@ApiTags('admin')
@Controller('admin/category-types')
export class CategoryTypesAdminController {
  constructor(private readonly types: CategoryTypesService) {}

  @Get()
  @RequireAuth()
  @RequireRole('admin', 'super_admin')
  async list() {
    return { categories: await this.types.listAll() };
  }

  @Post()
  @RequireAuth()
  @RequireRole('admin', 'super_admin')
  create(
    @CurrentActor() actor: AuthenticatedActor,
    @Body(new ZodValidationPipe(CreateCategoryTypeSchema)) body: CreateCategoryTypeInput,
  ) {
    return this.types.create(actor.userId, body);
  }

  @Patch(':key')
  @RequireAuth()
  @RequireRole('admin', 'super_admin')
  update(
    @CurrentActor() actor: AuthenticatedActor,
    @Param('key', new ZodValidationPipe(CategoryKeySchema)) key: string,
    @Body(new ZodValidationPipe(UpdateCategoryTypeSchema)) body: UpdateCategoryTypeInput,
  ) {
    return this.types.update(actor.userId, key, body);
  }
}

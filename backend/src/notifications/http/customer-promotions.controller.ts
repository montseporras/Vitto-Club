// PROMO-CATALOGO: las promociones activas que ve el Cliente en el Inicio (carrusel) y en su detalle. Solo el Cliente.
import { Controller, Get, UseFilters } from '@nestjs/common';
import { Roles } from '../../shared/security/roles.decorator.js';
import { PromotionCatalogService } from '../application/promotion-catalog.service.js';
import { toCustomerPromotionDto } from './dto/promotion-catalog-response.dto.js';
import { NotificationsExceptionFilter } from './filters/notifications-exception.filter.js';

@Controller('customers/me/promociones')
@Roles('CUSTOMER')
@UseFilters(NotificationsExceptionFilter)
export class CustomerPromotionsController {
  constructor(private readonly catalog: PromotionCatalogService) {}

  // GET /api/customers/me/promociones: las activas, la más nueva primero
  @Get()
  async list() {
    return (await this.catalog.listActive()).map(toCustomerPromotionDto);
  }
}

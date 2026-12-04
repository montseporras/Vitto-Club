import { Controller, Get, Param, ParseIntPipe, UseFilters } from '@nestjs/common';
import { CustomerAccountQueryService } from '../application/customer-account-query.service.js';
import { AccountsExceptionFilter } from './filters/accounts-exception.filter.js';
import { Roles } from '../../shared/security/roles.decorator.js';

// CTA-CLI: la ruta cuelga de "customers", pero el dueño es accounts (customers no importa accounts).
@Controller('customers')
@UseFilters(AccountsExceptionFilter)
export class CustomerAccountController {
  constructor(private readonly query: CustomerAccountQueryService) {}

  // GET /api/customers/:id/cuenta (contrato S5 §3.11.1). Solo el Administrador. No se audita.
  @Get(':id/cuenta')
  @Roles('ADMIN')
  async get(@Param('id', ParseIntPipe) id: number) {
    const view = await this.query.getByCustomerId(id);
    return {
      accountId: view.accountId,
      email: view.email,
      role: view.role,
      active: view.active,
      mustChangePassword: view.mustChangePassword,
      firstName: view.firstName,
      lastName: view.lastName,
      createdAt: view.createdAt.toISOString(),
    };
  }
}

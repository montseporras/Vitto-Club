import { Injectable, NotFoundException } from '@nestjs/common';
import { CustomersService } from '../../customers/application/customers.service.js';
import { CustomerAccountDetailRepository } from '../domain/port/customer-account-detail.repository.js';
import type { CustomerAccountDetail } from '../domain/port/customer-account-detail.repository.js';

export const CUSTOMER_NOT_FOUND_MESSAGE = 'No existe el cliente.';
export const CUSTOMER_WITHOUT_ACCOUNT_MESSAGE = 'El cliente no tiene cuenta.';

export type CustomerAccountView = CustomerAccountDetail & {
  role: 'CUSTOMER';
  firstName: string;
  lastName: string;
};

// CTA-CLI (contrato S5 §3.11, RF-08). Solo consulta: no abre transacción ni audita.
@Injectable()
export class CustomerAccountQueryService {
  constructor(
    private readonly customersService: CustomersService,
    private readonly accounts: CustomerAccountDetailRepository,
  ) {}

  async getByCustomerId(customerId: number): Promise<CustomerAccountView> {
    const customer = await this.findCustomer(customerId);
    const account = await this.accounts.findByCustomerId(customerId);
    if (!account) {
      throw new NotFoundException(CUSTOMER_WITHOUT_ACCOUNT_MESSAGE);
    }
    return {
      ...account,
      role: 'CUSTOMER',
      firstName: customer.getFirstName(),
      lastName: customer.getLastName(),
    };
  }

  // customers responde el 404 en inglés (Sprint 2): acá va el texto del contrato
  private async findCustomer(customerId: number) {
    try {
      return await this.customersService.findById(customerId);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException(CUSTOMER_NOT_FOUND_MESSAGE);
      }
      throw error;
    }
  }
}

import { NotFoundException } from '@nestjs/common';
import type { CustomersService } from '../../customers/application/customers.service.js';
import type { CustomerAccountDetailRepository } from '../domain/port/customer-account-detail.repository.js';
import { CustomerAccountQueryService } from './customer-account-query.service.js';

const customer = { getFirstName: () => 'Lucía', getLastName: () => 'Fernández' };
const account = {
  accountId: 31,
  email: 'lucia@example.com',
  active: true,
  mustChangePassword: false,
  createdAt: new Date('2026-10-20T14:00:00.000Z'),
};

describe('CustomerAccountQueryService (CTA-CLI)', () => {
  let customers: { findById: jest.Mock };
  let accounts: { findByCustomerId: jest.Mock };
  let service: CustomerAccountQueryService;

  beforeEach(() => {
    customers = { findById: jest.fn().mockResolvedValue(customer) };
    accounts = { findByCustomerId: jest.fn().mockResolvedValue(account) };
    service = new CustomerAccountQueryService(
      customers as unknown as CustomersService,
      accounts as unknown as CustomerAccountDetailRepository,
    );
  });

  it('CA-CC.1: junta la cuenta con el nombre y el apellido del cliente', async () => {
    await expect(service.getByCustomerId(7)).resolves.toEqual({
      ...account,
      role: 'CUSTOMER',
      firstName: 'Lucía',
      lastName: 'Fernández',
    });
  });

  it('CA-CC.3: sin cuenta → "El cliente no tiene cuenta."', async () => {
    accounts.findByCustomerId.mockResolvedValue(null);

    await expect(service.getByCustomerId(7)).rejects.toThrow('El cliente no tiene cuenta.');
  });

  it('CA-CC.3: cliente inexistente → "No existe el cliente."', async () => {
    customers.findById.mockRejectedValue(new NotFoundException('Customer with ID 7 not found'));

    await expect(service.getByCustomerId(7)).rejects.toThrow('No existe el cliente.');
    expect(accounts.findByCustomerId).not.toHaveBeenCalled();
  });

  it('otro error no se transforma en 404', async () => {
    customers.findById.mockRejectedValue(new Error('sin base'));

    await expect(service.getByCustomerId(7)).rejects.toThrow('sin base');
  });
});

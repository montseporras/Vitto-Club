// CTA-CLI (contrato S5 §3.11): la cuenta de acceso de un cliente, solo para consultarla. Nunca
// trae el hash de la contraseña.
export type CustomerAccountDetail = {
  accountId: number;
  email: string;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
};

export abstract class CustomerAccountDetailRepository {
  // null si el cliente no tiene cuenta
  abstract findByCustomerId(customerId: number): Promise<CustomerAccountDetail | null>;
}

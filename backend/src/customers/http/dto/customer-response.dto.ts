import { Customer, DocumentType } from '../../domain/customer.js';

export class CustomerResponseDto {
  id: number;
  firstName: string;
  lastName: string;
  documentType: DocumentType;
  documentNumber: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  active: boolean;
  deactivatedAt: string | null;
  createdAt: string;
  // FOTO-PERFIL (§3.5.3): solo en GET /customers/:id y /by-document. URL firmada o null
  photoUrl?: string | null;

  private constructor(customer: Customer) {
    this.id = customer.getId() as number;
    this.firstName = customer.getFirstName();
    this.lastName = customer.getLastName();
    this.documentType = customer.getDocumentType();
    this.documentNumber = customer.getDocumentNumber();
    this.email = customer.getEmail();
    this.phone = customer.getPhone();
    this.dateOfBirth = customer.getDateOfBirth()?.toISOString().slice(0, 10) ?? null;
    this.active = customer.isActive();
    this.deactivatedAt = customer.getDeactivatedAt()?.toISOString() ?? null;
    this.createdAt = customer.getCreatedAt().toISOString();
  }

  static fromDomain(customer: Customer, photoUrl?: string | null): CustomerResponseDto {
    const dto = new CustomerResponseDto(customer);
    if (photoUrl !== undefined) dto.photoUrl = photoUrl;
    return dto;
  }
}

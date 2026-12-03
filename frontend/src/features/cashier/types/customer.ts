import type { DocumentType } from '@/domain/documents'

/** Cliente tal como lo devuelve la API (CustomerResponseDto). */
export type Customer = {
  id: number
  firstName: string
  lastName: string
  documentType: DocumentType
  documentNumber: string
  email: string
  phone: string | null
  /** 'YYYY-MM-DD' */
  dateOfBirth: string | null
  active: boolean
  deactivatedAt: string | null
  createdAt: string
  /** URL firmada; llega en GET /customers/:id y /by-document (S5 §3.5.3) */
  photoUrl?: string | null
}

/** Body de POST /api/customers (RF-015). Igual a CreateCustomerDto del backend. */
export type CreateCustomerBody = {
  firstName: string
  lastName: string
  documentType: DocumentType
  documentNumber: string
  email: string
  phone?: string
  /** 'YYYY-MM-DD' */
  dateOfBirth?: string
}

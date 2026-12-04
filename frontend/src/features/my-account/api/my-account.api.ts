import { toApiError } from '@/shared/api/ApiError'
import { http } from '@/shared/api/http'
import type { MyMission } from '../types/missions'
import type { CustomerPromotion } from '../types/promotions'
import type {
  ChangePasswordBody,
  ClaimMissionRewardResult,
  MyPoints,
  MyProfile,
  UpdateMyProfileBody,
} from '../types/my-account'

/** GET /customers/me (§3.10.3): solo el Cliente, con el cliente del token. */
export async function getMyProfile() {
  try {
    const res = await http.get<MyProfile>('/customers/me')
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

/** PATCH /customers/me (§3.10.4): 200 con el perfil actualizado. */
export async function updateMyProfile(body: UpdateMyProfileBody) {
  try {
    const res = await http.patch<MyProfile>('/customers/me', body)
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

/** PUT /customers/me/foto (S5 §3.5.3): multipart con el campo `photo`. */
export async function uploadMyPhoto(file: File) {
  const form = new FormData()
  form.append('photo', file)
  try {
    const res = await http.put<{ photoUrl: string }>('/customers/me/foto', form)
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

/** DELETE /customers/me/foto: 204. */
export async function deleteMyPhoto() {
  try {
    await http.delete('/customers/me/foto')
  } catch (error) {
    throw toApiError(error)
  }
}

/** GET /customers/me/puntos (§3.10.1): saldo, nivel y vencimientos. */
export async function getMyPoints() {
  try {
    const res = await http.get<MyPoints>('/customers/me/puntos')
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

/** PATCH /customers/me/misiones/:id/reclamar (§3.3.3): reclama una misión completada. */
export async function claimMissionReward(customerMissionId: number) {
  try {
    const res = await http.patch<ClaimMissionRewardResult>(
      `/customers/me/misiones/${customerMissionId}/reclamar`,
    )
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

/**
 * PATCH /mi-cuenta/password (§3.11.1): 204 sin cuerpo. La cookie del refresh
 * tiene que viajar (withCredentials, en http.ts): con ella el backend sabe cuál
 * es la sesión actual y no la cierra.
 */
export async function changeMyPassword(body: ChangePasswordBody) {
  try {
    await http.patch('/mi-cuenta/password', body)
  } catch (error) {
    throw toApiError(error)
  }
}

/** GET /customers/me/misiones (S5 §3.3.2): las misiones del mes actual, sin paginado. */
export async function getMyMissions(period?: string) {
  try {
    const res = await http.get<MyMission[]>('/customers/me/misiones', {
      params: period ? { period } : undefined,
    })
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

/** PROMO-CATALOGO: GET /customers/me/promociones, las promociones activas, la más nueva primero. */
export async function getMyPromotions() {
  try {
    const res = await http.get<CustomerPromotion[]>('/customers/me/promociones')
    return res.data
  } catch (error) {
    throw toApiError(error)
  }
}

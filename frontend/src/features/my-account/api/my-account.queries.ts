import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { updateSessionUser } from '@/features/auth'
import type { ApiError } from '@/shared/api/ApiError'
import type {
  ChangePasswordBody,
  ClaimMissionRewardResult,
  MyProfile,
  UpdateMyProfileBody,
} from '../types/my-account'
import {
  changeMyPassword,
  claimMissionReward,
  deleteMyPhoto,
  getMyMissions,
  getMyPoints,
  getMyProfile,
  getMyPromotions,
  updateMyProfile,
  uploadMyPhoto,
} from './my-account.api'
import { myAccountKeys } from './my-account.keys'

export const useMyProfile = () =>
  useQuery<MyProfile, ApiError>({
    queryKey: myAccountKeys.profile(),
    queryFn: getMyProfile,
  })

export const useMyPoints = () =>
  useQuery({ queryKey: myAccountKeys.points(), queryFn: getMyPoints })

/** Foto de perfil (S5 §3.5.3): después de subir o quitar se vuelve a pedir el perfil. */
export const useUploadMyPhoto = () => {
  const qc = useQueryClient()
  return useMutation<{ photoUrl: string }, ApiError, File>({
    mutationFn: uploadMyPhoto,
    onSuccess: () => qc.invalidateQueries({ queryKey: myAccountKeys.profile() }),
  })
}

export const useRemoveMyPhoto = () => {
  const qc = useQueryClient()
  return useMutation<void, ApiError, void>({
    mutationFn: deleteMyPhoto,
    onSettled: () => qc.invalidateQueries({ queryKey: myAccountKeys.profile() }),
  })
}

/**
 * Reclama la recompensa (§3.3.3). Con éxito o con error se vuelven a pedir las misiones y el
 * saldo: con un 409 la misión ya cambió de estado (por ejemplo, se reclamó sola).
 */
export const useClaimMissionReward = () => {
  const qc = useQueryClient()
  return useMutation<ClaimMissionRewardResult, ApiError, number>({
    mutationFn: claimMissionReward,
    onSettled: () => qc.invalidateQueries({ queryKey: myAccountKeys.all }),
  })
}

/** Misiones del mes del Cliente (S5 §3.3.2). Las muestran "Mis canjes" y "Misiones". */
export const useMyMissions = (period?: string) =>
  useQuery({
    queryKey: myAccountKeys.missions(period),
    queryFn: () => getMyMissions(period),
  })

/**
 * Guarda los datos de contacto. Si cambió el correo, cambió también el de
 * acceso: se actualiza en la sesión, que sigue abierta (§3.10.4).
 */
export const useUpdateMyProfile = () => {
  const qc = useQueryClient()
  return useMutation<MyProfile, ApiError, UpdateMyProfileBody>({
    mutationFn: updateMyProfile,
    onSuccess: (profile) => {
      qc.setQueryData(myAccountKeys.profile(), profile)
      updateSessionUser({ email: profile.email })
    },
  })
}

/**
 * Cambia la contraseña propia. El 204 no trae nada: mustChangePassword pasa a
 * false en la sesión para que la ventana de cambio no vuelva a abrirse.
 */
export const useChangeMyPassword = () =>
  useMutation<void, ApiError, ChangePasswordBody>({
    mutationFn: changeMyPassword,
    onSuccess: () => updateSessionUser({ mustChangePassword: false }),
  })

/** PROMO-CATALOGO: las promociones activas del carrusel del Inicio y de su detalle. */
export const useMyPromotions = () =>
  useQuery({ queryKey: myAccountKeys.promotions(), queryFn: getMyPromotions })

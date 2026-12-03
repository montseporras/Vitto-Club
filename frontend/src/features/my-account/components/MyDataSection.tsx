import { DOCUMENT_TYPES } from '@/domain/documents'
import { DataList } from '@/shared/components/ui/DataList'
import { formatArgentinaDate } from '@/shared/lib/dates'
import type { MyProfile } from '../types/my-account'
import { ProfilePhotoEditor } from './ProfilePhotoEditor'
import { ProfileSection } from './ProfileSection'

/** "Mis datos" (§3.10.3): la foto de perfil (S5 §3.5.3) y los datos fijos, como texto. */
export function MyDataSection({ profile }: { profile: MyProfile }) {
  return (
    <ProfileSection title="Mis datos">
      <ProfilePhotoEditor profile={profile} />

      <DataList
        className="mt-5"
        items={[
          { label: 'Nombre y apellido', value: `${profile.firstName} ${profile.lastName}` },
          {
            label: 'Documento',
            value: `${DOCUMENT_TYPES[profile.documentType].label} ${profile.documentNumber}`,
          },
          { label: 'Fecha de alta', value: formatArgentinaDate(profile.createdAt) },
        ]}
      />

      <p className="mt-4 text-sm text-neutral-700">
        Para cambiar estos datos, comunicate con el restaurante.
      </p>
    </ProfileSection>
  )
}

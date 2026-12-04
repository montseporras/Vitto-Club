// "Cambiar foto" de Mis datos (FOTO-PERFIL, contrato S5 §3.5.3 y prototipo MiPerfil): elegir, vista
// previa, guardar o cancelar, y "Quitar foto".
import { useState } from 'react'
import { ImagePicker } from '@/shared/components/forms/ImagePicker'
import { Avatar } from '@/shared/components/ui/Avatar'
import { Button } from '@/shared/components/ui/Button'
import { useRemoveMyPhoto, useUploadMyPhoto } from '../api/my-account.queries'
import type { MyProfile } from '../types/my-account'

export function ProfilePhotoEditor({ profile }: { profile: MyProfile }) {
  const upload = useUploadMyPhoto()
  const remove = useRemoveMyPhoto()
  const [file, setFile] = useState<File | null>(null)
  // Cambiar la clave vuelve el selector a la foto guardada
  const [version, setVersion] = useState(0)
  const busy = upload.isPending || remove.isPending

  const reset = () => {
    setFile(null)
    setVersion((current) => current + 1)
  }

  return (
    <div className="grid justify-items-start gap-2.5">
      <ImagePicker
        key={version}
        label="Foto de perfil"
        photoUrl={profile.photoUrl}
        placeholder={
          <Avatar firstName={profile.firstName} lastName={profile.lastName} className="size-22 text-3xl" />
        }
        previewAlt="Tu foto de perfil"
        previewClassName="size-22 rounded-full"
        chooseLabel="Cambiar foto"
        removeLabel="Quitar foto"
        // Se encuadra en un círculo, como se ve; el archivo sale cuadrado de hasta 800 × 800 px
        crop={{ aspect: 1, shape: 'circle', width: 800, height: 800 }}
        hint="JPG, PNG o WebP de hasta 2 MB."
        error={upload.error?.message ?? remove.error?.message}
        disabled={busy}
        onSelect={(selected) => {
          upload.reset()
          remove.reset()
          setFile(selected)
        }}
        onRemove={() => {
          // Con una imagen sin guardar, "Quitar foto" solo la descarta
          if (file) reset()
          else remove.mutate(undefined, { onSettled: reset })
        }}
      />

      {file && (
        <div className="grid gap-1.5">
          <p className="text-xs text-accent-800">Vista previa de tu nueva foto</p>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={reset}>
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              loading={upload.isPending}
              disabled={busy}
              onClick={() => upload.mutate(file, { onSuccess: reset })}
            >
              Guardar foto
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

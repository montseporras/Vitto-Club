<#
  Cambia una foto o un video de la landing de La Vitto.

  Uso (desde PowerShell, en cualquier carpeta):
    & "<ruta del repo>\web\scripts\cambiar-media.ps1" -Archivo "C:\ruta\al\archivo" -Nombre <nombre>

  -Nombre es el lugar que se reemplaza:
    Video:  hero (el de arriba de todo).
    Fotos:  el nombre de la foto, sin .jpg, tal como está en web\public\landing-media\fotos\
            (por ejemplo lasagna, salon, eventoMesa). Para ver la lista: -Lista

  Qué hace:
    Videos: lo pasa a 1920 px, 30 cuadros, sin sonido y comprimido para la web (si viene en HDR,
            como los del celular, le corrige los colores) y saca la imagen que se ve mientras carga.
    Fotos:  la achica a 1600 px de lado largo y arma la miniatura cuadrada de 400 px.
  El archivo original no se toca. Necesita ffmpeg (ya está instalado en esta computadora).
#>
param(
  [string]$Archivo,
  [string]$Nombre,
  [switch]$Lista
)

$ErrorActionPreference = 'Stop'
$media = Join-Path $PSScriptRoot '..\public\landing-media' | Resolve-Path
$fotos = Join-Path $media 'fotos'
$videos = Join-Path $media 'videos'

if ($Lista) {
  Write-Host 'Video: hero'
  Write-Host 'Fotos:'
  Get-ChildItem $fotos -Filter *.jpg | Where-Object { $_.Name -notlike '*-thumb.jpg' } |
    ForEach-Object { Write-Host "  $($_.BaseName)" }
  exit 0
}

if (-not $Archivo -or -not $Nombre) {
  Write-Host 'Faltan datos. Ejemplo: .\cambiar-media.ps1 -Archivo "C:\Users\...\video.mp4" -Nombre hero'
  Write-Host 'Para ver los nombres posibles: .\cambiar-media.ps1 -Lista'
  exit 1
}
if (-not (Test-Path $Archivo)) { Write-Host "No encuentro el archivo: $Archivo"; exit 1 }

# ffmpeg: el del PATH o el que instaló winget
$ffmpeg = (Get-Command ffmpeg -ErrorAction SilentlyContinue).Source
if (-not $ffmpeg) {
  $ffmpeg = Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages" -Recurse -Filter ffmpeg.exe -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty FullName
}
if (-not $ffmpeg) { Write-Host 'No encuentro ffmpeg. Instalalo con: winget install Gyan.FFmpeg'; exit 1 }
$ffprobe = Join-Path (Split-Path $ffmpeg) 'ffprobe.exe'

if ($Nombre -eq 'hero') {
  $salida = Join-Path $videos "$Nombre.mp4"
  $transfer = & $ffprobe -v error -select_streams v:0 -show_entries stream=color_transfer -of csv=p=0 $Archivo
  $hdr = $transfer -match 'smpte2084|arib-std-b67'
  $filtro = 'scale=1920:-2,fps=30,format=yuv420p'
  if ($hdr) {
    $filtro = 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,' + $filtro
  }
  Write-Host "Convirtiendo el video$(if ($hdr) { ' (HDR)' })..."
  & $ffmpeg -v error -y -i $Archivo -an -vf $filtro -c:v libx264 -preset slow -crf 23 -movflags +faststart $salida
  & $ffmpeg -v error -y -i $salida -frames:v 1 -q:v 4 (Join-Path $videos "$Nombre-poster.jpg")
} else {
  $salida = Join-Path $fotos "$Nombre.jpg"
  if (-not (Test-Path $salida)) {
    Write-Host "No hay ninguna foto que se llame '$Nombre'. Para ver los nombres: .\cambiar-media.ps1 -Lista"
    exit 1
  }
  Write-Host 'Convirtiendo la foto...'
  & $ffmpeg -v error -y -i $Archivo -vf "scale='if(gt(iw,ih),min(1600,iw),-2)':'if(gt(iw,ih),-2,min(1600,ih))'" -q:v 4 $salida
  & $ffmpeg -v error -y -i $Archivo -vf 'scale=400:400:force_original_aspect_ratio=increase,crop=400:400' -q:v 5 (Join-Path $fotos "$Nombre-thumb.jpg")
}

if ($LASTEXITCODE -ne 0) { Write-Host 'ffmpeg falló; no se cambió nada más.'; exit 1 }
$mb = [math]::Round((Get-Item $salida).Length / 1MB, 1)
Write-Host "Listo: $salida ($mb MB). Recargá la página para verlo."

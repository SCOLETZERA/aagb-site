/** Lado maior da imagem depois de reduzida: nítida em tela cheia e leve para enviar pelo celular. */
export const MAX_IMAGE_SIDE = 1600
const JPEG_QUALITY = 0.85

/**
 * Reduz a foto no próprio aparelho e a converte em JPEG antes do envio. Uma foto de celular de alguns MB
 * vira algumas centenas de KB. Também tira metadados da foto (como localização), porque só os pixels são redesenhados.
 */
export async function shrinkImage(file: File): Promise<Blob> {
  const source = await decode(file)
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(source.width, source.height))
  const width = Math.max(1, Math.round(source.width * scale))
  const height = Math.max(1, Math.round(source.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Sem suporte a desenho de imagem.')
  // Fundo branco: PNG com transparência não fica preto ao virar JPEG.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, width, height)
  context.drawImage(source.image, 0, 0, width, height)
  source.image.close?.()

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Falha ao gerar a imagem.'))), 'image/jpeg', JPEG_QUALITY)
  })
}

async function decode(file: File): Promise<{ image: CanvasImageSource & { close?(): void }; width: number; height: number }> {
  if ('createImageBitmap' in window) {
    // "from-image" respeita a rotação gravada pela câmera do celular.
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { image: bitmap, width: bitmap.width, height: bitmap.height }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return { image: img, width: img.naturalWidth, height: img.naturalHeight }
  } finally {
    URL.revokeObjectURL(url)
  }
}

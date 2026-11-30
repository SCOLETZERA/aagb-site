import type { PrismaClient } from '@prisma/client'

/** Abaixo do limite de 4,5 MB por envio da Vercel. O painel reduz a foto antes, então costuma ficar bem menor. */
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024

/** Imagem enviada e ainda sem uso é guardada por este tempo, para dar tempo de terminar o cadastro. */
export const UNUSED_IMAGE_GRACE_MS = 24 * 3_600_000

export const IMAGE_URL_PREFIX = '/api/images/'

/**
 * Tipo da imagem pela assinatura do conteúdo, nunca pelo nome ou pelo tipo informado no envio.
 * Só JPEG, PNG e WebP. SVG fica de fora: é texto e pode carregar script.
 */
export function imageMime(data: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg'
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
  if (data.length >= 12 && data.subarray(0, 4).toString('latin1') === 'RIFF' && data.subarray(8, 12).toString('latin1') === 'WEBP') {
    return 'image/webp'
  }
  return null
}

/**
 * Apaga imagens enviadas há mais de um dia que nenhuma notícia, projeto ou produto usa
 * (cadastro desistido, imagem trocada ou item excluído). Devolve quantas foram apagadas.
 */
export async function purgeUnusedImages(prisma: PrismaClient, now = new Date()): Promise<number> {
  const where = { image: { startsWith: IMAGE_URL_PREFIX } }
  const select = { image: true } as const
  const rows = await Promise.all([
    prisma.article.findMany({ where, select }),
    prisma.project.findMany({ where, select }),
    prisma.product.findMany({ where, select }),
  ])
  const used = rows.flat().map((r) => r.image!.slice(IMAGE_URL_PREFIX.length))
  const { count } = await prisma.contentImage.deleteMany({
    where: { createdAt: { lt: new Date(now.getTime() - UNUSED_IMAGE_GRACE_MS) }, id: { notIn: used } },
  })
  return count
}

import { randomUUID } from 'node:crypto'
import multipart from '@fastify/multipart'
import type { FastifyInstance } from 'fastify'
import { AppError } from '../../lib/errors.js'
import { adminOf, requireAdmin } from '../../plugins/auth.js'
import { audit } from '../../services/audit.js'
import { IMAGE_URL_PREFIX, MAX_IMAGE_BYTES, imageMime } from '../../services/images.js'

/** Envio de imagens para notícias, projetos e produtos (área "Conteúdo do site"). Campo `file`, multipart. */
export async function adminImageRoutes(app: FastifyInstance) {
  const db = app.prisma
  await app.register(multipart, { limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0, parts: 1, headerPairs: 50 } })
  app.addHook('preHandler', requireAdmin('content'))

  app.post('/images', async (req, reply) => {
    if (!req.isMultipart()) throw new AppError(415, 'Envie a imagem como formulário com arquivo.')
    const file = await req.file()
    if (!file) throw new AppError(400, 'Escolha a imagem.')
    const data = await file.toBuffer()
    const mime = imageMime(data)
    if (!mime) throw new AppError(415, 'Use uma imagem JPG, PNG ou WebP.')

    const id = randomUUID()
    await db.contentImage.create({ data: { id, mime, data: new Uint8Array(data), sizeBytes: data.length } })
    await audit(db, adminOf(req).id, 'images.create', `images:${id}`)
    return reply.status(201).send({ url: `${IMAGE_URL_PREFIX}${id}` })
  })
}

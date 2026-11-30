import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { notFound } from '../lib/errors.js'

const params = z.object({ id: z.uuid() })

/** Imagens públicas do conteúdo. O id é aleatório e nunca muda de conteúdo: cache longo. */
export async function imageRoutes(app: FastifyInstance) {
  app.get('/images/:id', async (req, reply) => {
    const parsed = params.safeParse(req.params)
    if (!parsed.success) throw notFound('Imagem não encontrada.')
    const image = await app.prisma.contentImage.findUnique({ where: { id: parsed.data.id } })
    if (!image) throw notFound('Imagem não encontrada.')
    return reply
      .header('Content-Type', image.mime)
      .header('Content-Length', image.sizeBytes)
      .header('Cache-Control', 'public, max-age=31536000, immutable')
      .header('X-Content-Type-Options', 'nosniff')
      .send(Buffer.from(image.data))
  })
}

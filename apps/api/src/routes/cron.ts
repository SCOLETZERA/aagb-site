import { createHash, timingSafeEqual } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { AppError } from '../lib/errors.js'
import { purgeUnusedImages } from '../services/images.js'
import { anonymizeExpired, purgeOldSessions } from '../services/retention.js'

const digest = (value: string) => createHash('sha256').update(value).digest()

/**
 * Limpeza da LGPD chamada pelo agendador da Vercel (branch de teste). Na Vercel a API não fica ligada,
 * então o temporizador diário do server.ts não roda; o agendador chama esta rota uma vez por dia,
 * com o cabeçalho "Authorization: Bearer <CRON_SECRET>". Só existe quando CRON_SECRET está definido.
 */
export async function cronRoutes(app: FastifyInstance, options: { secret: string }) {
  const expected = digest(`Bearer ${options.secret}`)

  app.get('/cron/retencao', async (request, reply) => {
    // Compara resumos de tamanho fixo em tempo constante: o tempo da resposta não revela o segredo.
    if (!timingSafeEqual(digest(request.headers.authorization ?? ''), expected)) {
      throw new AppError(401, 'Não autorizado.')
    }
    const anonymized = await anonymizeExpired(app.prisma, app.config.PERSONAL_DATA_RETENTION_DAYS)
    const sessionsRemoved = await purgeOldSessions(app.prisma)
    const imagesRemoved = await purgeUnusedImages(app.prisma)
    request.log.info({ anonymized, sessionsRemoved, imagesRemoved }, 'retenção de dados pessoais aplicada (agendador)')
    return reply.header('cache-control', 'no-store').send({ anonymized, sessionsRemoved, imagesRemoved })
  })
}

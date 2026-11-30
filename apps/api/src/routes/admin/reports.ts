import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { requireAdmin, requireArea } from '../../plugins/auth.js'

const instant = z.string().datetime({ offset: true }).transform((v) => new Date(v))

/** Filtros da auditoria. Todos opcionais; juntos, valem todos ao mesmo tempo. */
const auditQuery = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  /** Id da conta, ou "sistema" para o que foi feito sem pessoa (limpeza automática, terminal). */
  userId: z.string().regex(/^[a-z0-9]{1,40}$/i).optional(),
  /** Tipo do registro: a parte da ação antes do primeiro ponto (ex.: "products", "auth"). */
  what: z.string().regex(/^[a-z-]{1,40}$/).optional(),
  /** Trecho do registro (ex.: o id do produto ou o protocolo). */
  target: z.string().trim().min(1).max(100).optional(),
  from: instant.optional(),
  to: instant.optional(),
})

/** Auditoria (área "accounts") e resumo do painel (aberto a toda conta ativa). */
export async function reportRoutes(app: FastifyInstance) {
  const db = app.prisma
  app.addHook('preHandler', requireAdmin())

  app.get('/audit', { preHandler: async (req) => requireArea(req, 'accounts') }, async (req) => {
    const { page, userId, what, target, from, to } = auditQuery.parse(req.query)
    return db.auditLog.findMany({
      where: {
        ...(userId && { userId: userId === 'sistema' ? null : userId }),
        ...(what && { action: { startsWith: `${what}.` } }),
        ...(target && { target: { contains: target, mode: 'insensitive' } }),
        ...((from || to) && { createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) } }),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      skip: (page - 1) * 100,
      include: { user: { select: { id: true, name: true } } },
    })
  })

  /** Contagens por status e vendas por produto (pedidos não cancelados). Sem dados pessoais. */
  app.get('/reports/summary', async () => {
    const [orders, serviceRequests, donationOffers, sales] = await Promise.all([
      db.order.groupBy({ by: ['status'], _count: { _all: true }, _sum: { totalCents: true } }),
      db.serviceRequest.groupBy({ by: ['status'], _count: { _all: true } }),
      db.donationOffer.groupBy({ by: ['status'], _count: { _all: true } }),
      db.orderLine.groupBy({
        by: ['productId', 'productName'],
        where: { order: { status: { not: 'cancelado' } } },
        _sum: { quantity: true },
      }),
    ])
    return {
      orders: orders.map((o) => ({ status: o.status, count: o._count._all, totalCents: o._sum.totalCents ?? 0 })),
      serviceRequests: serviceRequests.map((s) => ({ status: s.status, count: s._count._all })),
      donationOffers: donationOffers.map((d) => ({ status: d.status, count: d._count._all })),
      sales: sales.map((s) => ({ productId: s.productId, productName: s.productName, quantity: s._sum.quantity ?? 0 })),
    }
  })
}

import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, describe, expect, it } from 'vitest'
import { createTestDatabase, JWT_SECRET, ORIGIN } from './helpers.js'

// O adaptador da Vercel recebe (req, res) do Node a cada acesso e entrega ao Fastify.
const db = await createTestDatabase()
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: db.url,
  JWT_SECRET,
  CORS_ORIGINS: ORIGIN,
  COOKIE_SECURE: 'false',
  LOG_LEVEL: 'silent',
  BCRYPT_COST: '4',
})
const { default: handler } = await import('../src/vercel.js')

const server: Server = createServer((req, res) => void handler(req, res))
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
afterAll(async () => {
  await new Promise((resolve) => server.close(resolve))
  await db.drop()
})

describe('adaptador da Vercel', () => {
  it('responde as rotas da API com o caminho original', async () => {
    const health = await fetch(`${base}/api/health`)
    expect(health.status).toBe(200)
    expect(await health.json()).toEqual({ ok: true })
    const products = await fetch(`${base}/api/products`)
    expect(products.status).toBe(200)
    expect(((await products.json()) as unknown[]).length).toBeGreaterThan(0)
  })

  it('monta a API uma vez só e aguenta acessos ao mesmo tempo', async () => {
    const all = await Promise.all(Array.from({ length: 10 }, () => fetch(`${base}/api/health`)))
    expect(all.map((r) => r.status)).toEqual(Array(10).fill(200))
  })

  it('mantém as proteções: painel sem login dá 401', async () => {
    expect((await fetch(`${base}/api/admin/orders`)).status).toBe(401)
  })
})

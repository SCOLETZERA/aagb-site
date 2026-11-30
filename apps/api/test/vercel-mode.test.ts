import { describe, expect, it } from 'vitest'
import { ORIGIN, loggedIn, makeApp } from './helpers.js'

// Modo Vercel (branch de teste): PDFs guardados no banco e limpeza da LGPD chamada pelo agendador.
const CRON_SECRET = 'segredo-do-agendador-de-teste-123'
const app = await makeApp({ DOCUMENT_STORAGE: 'database', CRON_SECRET })
const admin = await loggedIn(app)

const boundary = '----aagb'
function multipart(fields: Record<string, string>, file: Buffer) {
  const parts = Object.entries(fields).map(([k, v]) => `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`)
  return Buffer.concat([
    Buffer.from(parts.join('')),
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="a.pdf"\r\nContent-Type: application/pdf\r\n\r\n`),
    file,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ])
}
const upload = (file: Buffer) =>
  app.inject({
    method: 'POST',
    url: '/api/admin/documents',
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': `multipart/form-data; boundary=${boundary}` },
    payload: multipart({ title: 'Balanço 2025', category: 'prestacao-de-contas', publishedAt: '2026-03-01' }, file),
  })
const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.from([0, 1, 2, 255]), Buffer.from('\n%%EOF')])

describe('PDFs guardados no banco (DOCUMENT_STORAGE=database)', () => {
  it('envia, baixa o mesmo conteúdo e apaga junto com o documento', async () => {
    const res = await upload(pdf)
    expect(res.statusCode).toBe(201)
    const { id } = res.json()
    const stored = await app.prisma.transparencyDocument.findUniqueOrThrow({ where: { id } })
    expect(await app.prisma.documentFile.count({ where: { storedName: stored.storedName } })).toBe(1)

    const file = await app.inject({ url: `/api/documents/${id}/file` })
    expect(file.statusCode).toBe(200)
    expect(file.headers['content-type']).toBe('application/pdf')
    expect(file.rawPayload.equals(pdf)).toBe(true)

    const del = await app.inject({ method: 'DELETE', url: `/api/admin/documents/${id}`, headers: { cookie: admin.cookie, origin: ORIGIN } })
    expect(del.statusCode).toBe(204)
    expect(await app.prisma.documentFile.count({ where: { storedName: stored.storedName } })).toBe(0)
  })

  it('limite de 4 MB, abaixo do limite de 4,5 MB por envio da Vercel', async () => {
    const big = Buffer.concat([pdf, Buffer.alloc(4 * 1024 * 1024)])
    expect((await upload(big)).statusCode).toBe(413)
    expect(await app.prisma.documentFile.count()).toBe(0)
  })
})

describe('limpeza da LGPD pelo agendador (CRON_SECRET)', () => {
  const cron = (authorization?: string) =>
    app.inject({ url: '/api/cron/retencao', headers: authorization ? { authorization } : {} })

  it('sem o segredo certo responde 401 e não roda nada', async () => {
    expect((await cron()).statusCode).toBe(401)
    expect((await cron('Bearer errado')).statusCode).toBe(401)
    expect((await cron(CRON_SECRET)).statusCode).toBe(401)
  })

  it('com o segredo roda a anonimização e a limpeza de sessões', async () => {
    const res = await cron(`Bearer ${CRON_SECRET}`)
    expect(res.statusCode).toBe(200)
    expect(res.json()).toMatchObject({ anonymized: expect.any(Object), sessionsRemoved: expect.any(Number) })
    expect(res.headers['cache-control']).toBe('no-store')
  })
})

describe('sem as variáveis do modo Vercel', () => {
  it('a rota do agendador não existe', async () => {
    const plain = await makeApp()
    expect((await plain.inject({ url: '/api/cron/retencao', headers: { authorization: 'Bearer x' } })).statusCode).toBe(404)
  })

  it('CRON_SECRET curto impede a API de subir', async () => {
    await expect(makeApp({ CRON_SECRET: 'curto' })).rejects.toThrow(/CRON_SECRET/)
  })
})

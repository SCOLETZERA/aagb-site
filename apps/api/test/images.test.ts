import { describe, expect, it } from 'vitest'
import { purgeUnusedImages } from '../src/services/images.js'
import { ORIGIN, loggedIn, makeApp } from './helpers.js'

const app = await makeApp()
const admin = await loggedIn(app)

// Começos de arquivo reais de cada formato, seguidos de bytes quaisquer.
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), Buffer.from('JFIF imagem de teste')])
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('png de teste')])
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x20, 0, 0, 0]), Buffer.from('WEBPVP8 webp de teste')])
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')

const boundary = '----aagb-img'
function multipart(file: Buffer, filename = 'foto.jpg', type = 'image/jpeg') {
  return Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${type}\r\n\r\n`),
    file,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ])
}
const upload = (file: Buffer, who = admin, filename?: string, type?: string) =>
  app.inject({
    method: 'POST',
    url: '/api/admin/images',
    headers: { cookie: who.cookie, origin: ORIGIN, 'content-type': `multipart/form-data; boundary=${boundary}` },
    payload: multipart(file, filename, type),
  })

describe('imagens do conteúdo', () => {
  it('guarda JPEG, PNG e WebP e devolve o endereço público', async () => {
    for (const [file, mime] of [[JPEG, 'image/jpeg'], [PNG, 'image/png'], [WEBP, 'image/webp']] as const) {
      const res = await upload(file)
      expect(res.statusCode, mime).toBe(201)
      const { url } = res.json() as { url: string }
      expect(url).toMatch(/^\/api\/images\/[0-9a-f-]{36}$/)

      const got = await app.inject(url)
      expect(got.statusCode).toBe(200)
      expect(got.headers['content-type']).toBe(mime)
      expect(got.headers['cache-control']).toContain('immutable')
      expect(got.headers['x-content-type-options']).toBe('nosniff')
      expect(got.rawPayload.equals(file)).toBe(true)
    }
  })

  it('o tipo vem do conteúdo, não do nome: SVG, PDF ou texto com nome .jpg são recusados', async () => {
    expect((await upload(SVG, admin, 'foto.jpg', 'image/jpeg')).statusCode).toBe(415)
    expect((await upload(Buffer.from('%PDF-1.4 x'), admin, 'foto.png', 'image/png')).statusCode).toBe(415)
    expect((await upload(Buffer.alloc(0))).statusCode).toBe(415)
  })

  it('recusa imagem acima de 3 MB', async () => {
    const big = Buffer.concat([JPEG, Buffer.alloc(3 * 1024 * 1024)])
    expect((await upload(big)).statusCode).toBe(413)
  })

  it('só quem tem "Conteúdo do site" envia imagens', async () => {
    const other = await loggedIn(app, ['inbox', 'documents', 'accounts'])
    expect((await upload(JPEG, other)).statusCode).toBe(403)
    const anon = await app.inject({ method: 'POST', url: '/api/admin/images', headers: { origin: ORIGIN } })
    expect(anon.statusCode).toBe(401)
  })

  it('imagem inexistente ou endereço malformado dá 404', async () => {
    expect((await app.inject('/api/images/00000000-0000-4000-8000-000000000000')).statusCode).toBe(404)
    expect((await app.inject('/api/images/..%2f..%2fetc')).statusCode).toBe(404)
  })

  it('notícias, projetos e produtos aceitam a imagem enviada, opcional', async () => {
    const { url } = (await upload(JPEG)).json() as { url: string }
    const as = (method: 'POST' | 'PUT', path: string, payload: object) =>
      app.inject({ method, url: `/api/admin/content/${path}`, headers: { cookie: admin.cookie, origin: ORIGIN }, payload })

    const project = { title: 'Cisternas', status: 'planejado', summary: 'Resumo do projeto.', body: ['Texto.'], icon: 'drop' }
    expect((await as('POST', 'projects', { ...project, id: 'cisternas', image: url, imageAlt: 'Cisterna nova' })).statusCode).toBe(201)
    expect((await app.inject('/api/projects/cisternas')).json()).toMatchObject({ image: url, imageAlt: 'Cisterna nova' })
    expect((await as('POST', 'projects', { ...project, id: 'sem-imagem' })).statusCode).toBe(201)
    expect((await app.inject('/api/projects/sem-imagem')).json()).not.toHaveProperty('image')

    const product = { name: 'Doce de leite', category: 'Laticínios', priceCents: 1500, unit: 'pote 300 g', producer: 'Sítio', description: 'Caseiro.', stock: 4, icon: 'leaf', active: true }
    expect((await as('POST', 'products', { ...product, id: 'doce-de-leite', image: url, imageAlt: 'Pote de doce' })).statusCode).toBe(201)
    expect((await app.inject('/api/products/doce-de-leite')).json()).toMatchObject({ image: url, imageAlt: 'Pote de doce' })
    // Editar sem a imagem a remove, como nas notícias.
    expect((await as('PUT', 'products/doce-de-leite', product)).statusCode).toBe(200)
    expect((await app.inject('/api/products/doce-de-leite')).json()).not.toHaveProperty('image')

    expect((await as('POST', 'products', { ...product, id: 'img-ruim', image: 'javascript:alert(1)' })).statusCode).toBe(400)
  })

  it('a limpeza diária apaga só imagens sem uso enviadas há mais de um dia', async () => {
    const urlOf = async () => ((await upload(JPEG)).json() as { url: string }).url
    const used = await urlOf()
    const unused = await urlOf()
    const recent = await urlOf()
    const news = { title: 'Feira', publishedAt: '2026-11-30', summary: 'Resumo.', body: ['Texto.'], icon: 'leaf', image: used }
    await app.inject({ method: 'POST', url: '/api/admin/content/news', headers: { cookie: admin.cookie, origin: ORIGIN }, payload: { ...news, id: 'feira-com-foto' } })

    const tomorrow = new Date(Date.now() + 25 * 3_600_000)
    const idOf = (url: string) => url.split('/').pop()!
    await app.prisma.contentImage.update({ where: { id: idOf(recent) }, data: { createdAt: new Date(Date.now() + 24 * 3_600_000) } })
    const removed = await purgeUnusedImages(app.prisma, tomorrow)

    expect(removed).toBeGreaterThanOrEqual(1)
    expect((await app.inject(used)).statusCode).toBe(200)
    expect((await app.inject(recent)).statusCode).toBe(200)
    expect((await app.inject(unused)).statusCode).toBe(404)
  })
})

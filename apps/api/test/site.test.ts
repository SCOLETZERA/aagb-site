import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { makeApp } from './helpers.js'
import { TMP_DIR } from './paths.js'

// Um "site gerado" de mentira, com a mesma forma do apps/web/dist.
const THEME_SCRIPT = "try { document.documentElement.dataset.theme = 'dark' } catch (e) {}"
const root = path.join(TMP_DIR, `site-${randomUUID()}`)
const dist = path.join(root, 'dist')
mkdirSync(path.join(dist, 'assets'), { recursive: true })
writeFileSync(
  path.join(dist, 'index.html'),
  `<!doctype html><html><head><script>${THEME_SCRIPT}</script><script type="module" src="/assets/app-abc123.js"></script></head><body><div id="root"></div></body></html>`,
)
writeFileSync(path.join(dist, 'assets', 'app-abc123.js'), 'console.log("site")')
writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\n')
// Arquivo fora da pasta do site: nunca pode ser entregue.
writeFileSync(path.join(root, 'segredo.txt'), 'NAO-PODE-VAZAR')

const app = await makeApp({ WEB_DIST_DIR: dist })
const get = (url: string) => app.inject({ method: 'GET', url })
const themeHash = `'sha256-${createHash('sha256').update(THEME_SCRIPT).digest('base64')}'`

describe('API entregando o site no mesmo endereço (hospedagem de teste)', () => {
  it('entrega a página inicial com política de segurança própria do site', async () => {
    const res = await get('/')
    expect(res.statusCode).toBe(200)
    expect(res.headers['content-type']).toMatch(/^text\/html/)
    expect(res.body).toContain('<div id="root">')
    expect(res.headers['cache-control']).toBe('no-cache')
    const csp = String(res.headers['content-security-policy'])
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain(`script-src 'self' ${themeHash}`)
    expect(csp).toContain("connect-src 'self'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).not.toContain('unsafe-inline')
  })

  it('páginas do site (inclusive o painel) devolvem o index.html', async () => {
    for (const url of ['/produtos', '/admin', '/admin/contas?x=1']) {
      const res = await get(url)
      expect(res.statusCode, url).toBe(200)
      expect(res.body, url).toContain('<div id="root">')
    }
  })

  it('arquivos gerados vão com o tipo certo e cache longo', async () => {
    const js = await get('/assets/app-abc123.js')
    expect(js.statusCode).toBe(200)
    expect(js.headers['content-type']).toMatch(/javascript/)
    expect(js.headers['cache-control']).toBe('public, max-age=31536000, immutable')
    const robots = await get('/robots.txt')
    expect(robots.statusCode).toBe(200)
    expect(robots.headers['content-type']).toMatch(/^text\/plain/)
  })

  it('arquivo que não existe dá 404, sem cair na página inicial', async () => {
    expect((await get('/assets/nao-existe.js')).statusCode).toBe(404)
    expect((await get('/img/foto.png')).statusCode).toBe(404)
  })

  it('nunca entrega arquivo de fora da pasta do site', async () => {
    for (const url of ['/../segredo.txt', '/..%2fsegredo.txt', '/%2e%2e/segredo.txt', '/assets/..%2f..%2fsegredo.txt', '/..%5csegredo.txt']) {
      const res = await get(url)
      expect(res.body, url).not.toContain('NAO-PODE-VAZAR')
    }
    expect((await get('/%E0%A4%A')).statusCode).toBe(400)
  })

  it('a API continua igual: JSON, CSP fechada e 404 em JSON', async () => {
    const products = await get('/api/products')
    expect(products.statusCode).toBe(200)
    expect(products.headers['content-type']).toMatch(/application\/json/)
    expect(String(products.headers['content-security-policy'])).toContain("default-src 'none'")
    const missing = await get('/api/nao-existe')
    expect(missing.statusCode).toBe(404)
    expect(missing.json()).toHaveProperty('message')
  })
})

describe('sem WEB_DIST_DIR', () => {
  it('a API não entrega site nenhum', async () => {
    const plain = await makeApp()
    const res = await plain.inject({ method: 'GET', url: '/' })
    expect(res.statusCode).toBe(404)
    expect(res.headers['content-type']).toMatch(/application\/json/)
  })

  it('pasta sem index.html impede a API de subir', async () => {
    const empty = path.join(TMP_DIR, `vazio-${randomUUID()}`)
    mkdirSync(empty, { recursive: true })
    await expect(makeApp({ WEB_DIST_DIR: empty })).rejects.toThrow(/index\.html/)
  })
})

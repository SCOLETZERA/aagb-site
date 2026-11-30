import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// O vercel.json fica fora do código testado em execução: estes testes impedem que ele saia de sincronia.
const root = new URL('../../../', import.meta.url)
const vercel = JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8')) as {
  buildCommand: string
  outputDirectory: string
  rewrites: { source: string; destination: string }[]
  headers: { source: string; headers: { key: string; value: string }[] }[]
  crons: { path: string; schedule: string }[]
}
const indexHtml = readFileSync(new URL('apps/web/index.html', root), 'utf8')
const inlineHashes = [...indexHtml.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(
  (m) => `'sha256-${createHash('sha256').update(m[1] ?? '').digest('base64')}'`,
)
const siteHeaders = vercel.headers.find((h) => h.source === '/((?!api/).*)')?.headers ?? []
const csp = siteHeaders.find((h) => h.key === 'Content-Security-Policy')?.value ?? ''

describe('configuração da Vercel', () => {
  it('a CSP do site libera exatamente os scripts do index.html (por hash) e nada inline', () => {
    expect(inlineHashes.length).toBeGreaterThan(0)
    for (const hash of inlineHashes) expect(csp).toContain(hash)
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("connect-src 'self'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).not.toContain('unsafe-inline')
  })

  it('o site é gerado com a API no mesmo endereço e o limite de 4 MB dos PDFs', () => {
    expect(vercel.buildCommand).toContain('VITE_API_URL=/')
    expect(vercel.buildCommand).toContain('VITE_DOCUMENT_MAX_MB=4')
    expect(vercel.outputDirectory).toBe('apps/web/dist')
  })

  it('/api vai para a função; o resto, para o index.html do site', () => {
    expect(existsSync(new URL('api/index.mjs', root))).toBe(true)
    expect(vercel.rewrites[0]).toEqual({ source: '/api/:path*', destination: '/api' })
    expect(vercel.rewrites.at(-1)?.destination).toBe('/index.html')
  })

  it('o agendador chama a rota da limpeza da LGPD uma vez por dia', () => {
    expect(vercel.crons).toEqual([{ path: '/api/cron/retencao', schedule: expect.stringMatching(/^\d+ \d+ \* \* \*$/) }])
  })
})

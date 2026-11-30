import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { FastifyInstance } from 'fastify'
import { AppError, notFound } from '../lib/errors.js'

/**
 * Entrega o site gerado (apps/web/dist) pela própria API, no mesmo endereço.
 *
 * Só para a HOSPEDAGEM DE TESTE: com um endereço só, os cookies do painel (SameSite=Strict) funcionam
 * sem domínio próprio. Ligado apenas quando WEB_DIST_DIR está definido; sem ele, nada muda na API.
 */

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

/** Hash dos scripts escritos dentro do index.html (o do tema), para liberá-los na CSP sem 'unsafe-inline'. */
function inlineScriptHashes(html: string): string[] {
  const hashes: string[] = []
  for (const match of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)) {
    hashes.push(`'sha256-${createHash('sha256').update(match[1] ?? '').digest('base64')}'`)
  }
  return hashes
}

export function registerSite(app: FastifyInstance, distDir: string) {
  const root = path.resolve(distDir)
  const indexFile = path.join(root, 'index.html')
  if (!existsSync(indexFile)) throw new Error(`WEB_DIST_DIR: não achei ${indexFile}. Gere o site antes (npm run build).`)
  const indexHtml = readFileSync(indexFile)

  const siteCsp = [
    "default-src 'self'",
    `script-src 'self' ${inlineScriptHashes(indexHtml.toString('utf8')).join(' ')}`.trim(),
    "style-src 'self'",
    // https: para imagens de notícias com endereço externo; data: para os ícones embutidos no CSS.
    "img-src 'self' https: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')

  // Fica de fora do limite global por IP: uma página carrega vários arquivos de uma vez.
  app.get('/*', { config: { rateLimit: false } }, async (request, reply) => {
    const rawPath = request.url.split('?')[0] ?? '/'
    if (rawPath === '/api' || rawPath.startsWith('/api/')) throw notFound('Recurso não encontrado.')

    let pathname: string
    try {
      pathname = decodeURIComponent(rawPath)
    } catch {
      throw new AppError(400, 'Endereço inválido.')
    }
    if (pathname.includes('\0')) throw new AppError(400, 'Endereço inválido.')

    // Resolve dentro da pasta do site e recusa qualquer coisa que escape dela ("..", barras invertidas).
    const file = path.resolve(root, `.${pathname.replaceAll('\\', '/')}`)
    const inside = file === root || file.startsWith(root + path.sep)
    if (inside && file !== root && existsSync(file) && statSync(file).isFile()) {
      const ext = path.extname(file).toLowerCase()
      const type = TYPES[ext]
      if (type) {
        reply.header('content-type', type)
        reply.header('cache-control', pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache')
        if (ext === '.html') reply.header('content-security-policy', siteCsp)
        return reply.send(await readFile(file))
      }
    }

    // Arquivo com extensão que não existe: 404 de verdade, para não mascarar um link quebrado.
    if (path.extname(pathname)) throw notFound('Arquivo não encontrado.')

    // Qualquer outra página (/, /produtos, /admin/…) é do site: o React decide o que mostrar.
    reply.header('content-type', TYPES['.html'])
    reply.header('cache-control', 'no-cache')
    reply.header('content-security-policy', siteCsp)
    return reply.send(indexHtml)
  })
}

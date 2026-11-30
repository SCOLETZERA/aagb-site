/**
 * Entrada da API na Vercel (branch de teste). Lá a API não fica ligada: cada acesso chega como (req, res)
 * do Node e é entregue ao Fastify. A API é montada uma vez por instância e reaproveitada.
 * A limpeza diária da LGPD não roda aqui; o agendador da Vercel chama /api/cron/retencao.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { FastifyInstance } from 'fastify'
import { buildApp } from './app.js'
import { loadConfig } from './config.js'

let ready: Promise<FastifyInstance> | undefined

function getApp(): Promise<FastifyInstance> {
  ready ??= (async () => {
    const app = await buildApp(loadConfig())
    await app.ready()
    return app
  })().catch((error: unknown) => {
    // Falhou ao montar (ex.: configuração inválida): tenta de novo no próximo acesso.
    ready = undefined
    throw error
  })
  return ready
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const app = await getApp()
    app.server.emit('request', req, res)
  } catch (error) {
    // A mensagem de "Configuração inválida" só cita nomes de variáveis e regras, nunca valores: ajuda a
    // achar o que falta nas variáveis da Vercel. De outros erros, só o nome (podem citar dados).
    const detail = error instanceof Error ? (error.message.startsWith('Configuração inválida') ? error.message : error.name) : 'erro'
    console.error('API não iniciou:', detail)
    res.statusCode = 500
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ message: 'Erro interno. Tente novamente mais tarde.' }))
  }
}

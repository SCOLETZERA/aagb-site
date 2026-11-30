// Função da Vercel (branch de teste): todo acesso a /api/* chega aqui (veja vercel.json) e vai para o Fastify.
// O código da API é gerado no build (npm run build -w apps/api) em apps/api/dist/vercel.js.
export { default } from '../apps/api/dist/vercel.js'

# AAGB – API

Back-end do site da AAGB: Fastify + Prisma + Zod, com autenticação JWT em cookie para o painel administrativo.
Implementa o contrato `Api` do front (`apps/web/src/services/api.ts`) e valida os formulários com os mesmos schemas Zod, que ficam em `packages/shared`.

## Primeiros passos (a partir da raiz do repositório)

```bash
npm install                                  # também gera o client do Prisma
cp apps/api/.env.example apps/api/.env       # preencha JWT_SECRET
npm run db:local -w apps/api                 # Postgres local; deixe aberto e use outro terminal
npm run db:migrate -w apps/api               # cria as tabelas (aplica prisma/migrations)
npm run db:seed -w apps/api                  # dados de exemplo (não são dados reais); com SEED_ADMIN_* no .env, cria uma conta de teste do painel
npm run user:create -w apps/api -- --email voce@exemplo.org --name "Seu Nome"   # no PowerShell: npm.cmd em vez de npm
npm run dev:api                              # http://localhost:3333
```

Para o front usar a API, crie `apps/web/.env.local` com `VITE_API_URL=http://localhost:3333`.

## Comandos

| Comando | Para quê |
| --- | --- |
| `npm run dev -w apps/api` | servidor com recarga automática |
| `npm test -w apps/api` | testes de integração num Postgres 17 temporário (cada arquivo usa um banco descartável) |
| `npm run db:local -w apps/api` | Postgres local para desenvolvimento (dados em `.pgdata`) |
| `npm run db:migrate -w apps/api` | aplica as migrações (desenvolvimento e produção) |
| `npm run db:migrate:dev -w apps/api` | cria uma migração nova depois de mudar `schema.prisma` |
| `npm run db:reset -w apps/api` | apaga o banco local, reaplica as migrações e os dados de exemplo |
| `npm run typecheck -w apps/api` / `npm run lint -w apps/api` | tipos e lint |
| `npm run build -w apps/api` | gera `dist/server.js` e `dist/create-user.js` com esbuild |
| `npm start -w apps/api` | roda o build |

## Rotas

Públicas (sem login):

- `GET /api/news`, `/api/news/:id`, `/api/projects`, `/api/projects/:id`, `/api/partners`, `/api/partners/:id`, `/api/products`, `/api/products/:id`, `/api/services`, `/api/needs`, `/api/donations`, `/api/documents`
- `GET /api/documents/:id/file`: download do PDF, sempre como anexo
- `POST /api/orders` `{ order, lines: [{ productId, quantity }] }`, `POST /api/service-requests`, `POST /api/donation-offers`: devolvem `201 { protocol }`

Painel (`/api/admin`, cookie de sessão):

Todas as contas do painel são administradoras: quem entra faz tudo, sem separação de papéis. Cada rota abaixo exige login (um teste garante isso para toda rota nova). Criar, alterar e trocar senha de contas exigem também a senha confirmada há até 5 minutos naquele login (`POST auth/confirm`); sem isso, a resposta é 403 com `code: "confirm_password"`.

| Rota |
| --- |
| `POST auth/login`, `POST auth/refresh`, `POST auth/logout`, `GET auth/me`, `POST auth/confirm` (`{ password }`) |
| `GET/PATCH orders`, `service-requests`, `donation-offers` (+ `POST :id/anonymize`) |
| `GET/POST/PUT/DELETE content/{news,projects,partners,products,services,needs,donations}` |
| `POST documents` (multipart: `title`, `category`, `publishedAt` e depois `file`), `DELETE documents/:id` |
| `GET reports/summary`, `GET audit` |
| `GET users`; `POST users`, `PATCH users/:id` e `PUT users/:id/password` com confirmação recente |

Contas antigas que ainda tenham o papel "diretoria" no banco entram como administradoras; o campo `role` não é mais consultado.

Erros: `{ "message": "texto em português", "fields"?: { "campo": "erro" } }` com o status HTTP adequado.

## Segurança: o que está implementado

- **Senhas** com bcrypt (custo 12, mínimo 12 caracteres). Login devolve sempre "E-mail ou senha incorretos.", com hash fictício quando o usuário não existe, para não revelar quem tem conta.
- **Força bruta**: bloqueio progressivo da conta após 5 falhas (1, 2, 4… até 60 minutos) e limite de 10 tentativas de login por minuto por IP.
- **Sessão**: access token JWT HS256 de 15 minutos e refresh token opaco de 7 dias, ambos em cookies `HttpOnly; SameSite=Strict; Secure`. Só o hash SHA-256 do refresh vai ao banco. Cada uso troca o token; reusar um token antigo revoga todas as sessões daquele login. Usuário e sessão são conferidos no banco a cada requisição, então logout, desativação e troca de papel valem na hora.
- **CSRF**: rotas do painel que mudam dados exigem `Origin` da lista `CORS_ORIGINS`; o servidor só aceita JSON (e multipart no upload), que outro site não consegue enviar sem passar pelo CORS.
- **Pedidos**: o cliente manda só produto e quantidade; preço e total vêm do banco. O pedido só confere se a quantidade cabe no estoque atual e **não baixa o estoque**, para que pedidos falsos não esgotem a vitrine. A baixa acontece quando a diretoria marca o pedido como concluído, com update condicional (`stock >= quantidade`) na transação: se faltar produto, a conclusão é recusada com o nome do item. Sair de concluído devolve o estoque.
- **Validação**: Zod em toda entrada, com limites de tamanho; corpo JSON de até 64 KB; formulários públicos limitados a 5 envios por minuto por IP.
- **Cabeçalhos**: helmet (CSP `default-src 'none'`, HSTS, nosniff, `no-referrer`), CORS só com as origens configuradas, `Cache-Control: no-store` no painel.
- **Upload**: só PDF, conferido pela assinatura `%PDF-` do conteúdo; até 10 MB; salvo com nome aleatório; servido com `Content-Type: application/pdf` e `Content-Disposition: attachment`.
- **LGPD**: o endereço só é guardado em entregas. Dados pessoais são anonimizados após `PERSONAL_DATA_RETENTION_DAYS` (365 por padrão), ao iniciar e a cada 24 h, e o painel pode anonimizar um registro a pedido do titular. Logs não registram IP, cabeçalhos, query string nem corpo.
- **Auditoria**: login e toda escrita do painel registram quem, o quê e quando, sem dados pessoais.
- **Configuração**: tudo vem de variáveis de ambiente validadas ao iniciar; em produção a API recusa subir com cookies sem `Secure` ou bcrypt abaixo de 12.

## Produção

- **Banco**: Postgres no Supabase, passo a passo em [`docs/supabase.md`](../../docs/supabase.md).
  - `DATABASE_URL` (pooler, porta 6543, `pgbouncer=true`) e `DIRECT_URL` (porta 5432, só migrações), ambos com `schema=aagb&sslmode=require`; a API recusa subir sem isso;
  - rode `npm run db:migrate -w apps/api` antes de subir cada versão nova.
- **HTTPS** obrigatório (`COOKIE_SECURE=true`). Atrás de proxy, `TRUST_PROXY=1` (o número de proxies à frente da API); nunca `true`, que aceitaria qualquer `X-Forwarded-For` e anularia o limite por IP.
- **Mesmo site**: os cookies são `SameSite=Strict`, então o front e a API precisam estar no mesmo site (ex.: `aagb.org.br` e `api.aagb.org.br`).
- **`UPLOAD_DIR`** precisa estar num disco persistente, com backup junto com o banco.
- O CSP aqui vale só para as respostas da API; o servidor que entrega o front precisa do próprio CSP.

## Dependências

- `package-lock.json` versionado; rode `npm audit` antes de cada deploy.
- Scripts de instalação ficam bloqueados por padrão (npm 12). Os aprovados estão em `allowScripts` no `package.json` da raiz, presos à versão: atualizar `bcrypt`, `prisma`, `@prisma/client`, `@prisma/engines` ou `esbuild` exige aprovar de novo (`npm install-scripts approve <pacote>`).
- `embedded-postgres` (Postgres dos testes e do desenvolvimento) fica fixo em `17.11.0-beta.19`, a mesma versão 17 de Postgres usada pelo Supabase; "beta" é do empacotamento, não do Postgres. O script de instalação dele não faz nada no Windows e não foi aprovado.
- Situação em 03/11/2026: os 3 avisos altos da CLI do Prisma 6 (`deepmerge-ts` < 8, estouro de pilha ao mesclar objetos recursivos) foram resolvidos com `overrides` no `package.json` da raiz, que força `deepmerge-ts@8.0.2`. Ao migrar para o Prisma 7, remova esse override. Em 29/11/2026, outro `override` força `effect@3.22.4` (a CLI do Prisma 6.19 trava `effect@3.21.0`, com o aviso alto GHSA-7589-6fvf-x4pw, de negação de serviço por expressão regular). Ao atualizar o Prisma, confira se ainda é preciso. Restam 12 avisos moderados (`minimatch` < 11.0.1, negação de serviço por amplificação de globs) vindos do ESLint, do `typescript-eslint` e do `eslint-plugin-jsx-a11y`: ferramentas só de desenvolvimento, que não entram em `dist/` nem recebem dados de usuários.
  - Não há correção sem quebrar: em 04/11/2026 o ESLint mais novo (10.14) ainda depende de `minimatch@^10`, e o `jsx-a11y` 6.10.2 de `minimatch@^3`. Um `overrides` forçando `minimatch@11.0.4` zera o `npm audit`, mas o ESLint para de rodar (a API do `minimatch` 11 mudou). Foi testado e revertido. Não use `npm audit fix --force` nem esse override.
  - Revisar quando o ESLint e o `jsx-a11y` lançarem versões que dependam de `minimatch` >= 11.0.1.

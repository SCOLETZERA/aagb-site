# Hospedagem de teste: site e API no mesmo endereço

> **Só para testes.** Esta branch (`teste/hospedagem-unica`) faz a API entregar também o site, para testar tudo numa hospedagem gratuita **sem domínio próprio**. A publicação definitiva continua seguindo `docs/supabase.md`, com domínio.

**Vai usar a Vercel?** Siga `docs/vercel.md`. Este guia é para serviços que rodam um servidor Node comum (como o Render).

## Por que existe
O login do painel usa cookies que só voltam para o **mesmo site**. Endereços gratuitos de hospedagem (ex.: `algo.onrender.com` e `algo.vercel.app`) contam como sites diferentes, e o painel não entraria. Com a API entregando o site, tudo fica num endereço só e o login funciona.

## O que muda no código
- Com a variável `WEB_DIST_DIR` definida, a API entrega o site gerado (`apps/web/dist`). Sem ela, a API fica exatamente como na `main`.
  - Qualquer página (`/`, `/produtos`, `/admin`…) recebe o `index.html`.
  - Os arquivos gerados (`/assets/…`) saem com cache longo.
  - Endereços em `/api` continuam sendo da API.
- As páginas do site recebem uma política de segurança (CSP) própria. Ela libera só os arquivos do próprio endereço e o script de tema do `index.html`, pelo hash, sem `unsafe-inline`.
- As respostas da API mantêm a política fechada de antes.
- Nenhum arquivo de fora da pasta do site é entregue (os testes tentam `..`, `%2e%2e`, `%2f` e barra invertida).
- O site é gerado com `VITE_API_URL=/`, ou seja, a API no mesmo endereço.

## Passo a passo (exemplo: um serviço Node com plano gratuito)
Pré-requisito: o projeto de teste no Supabase e as migrações aplicadas (`docs/supabase.md`, passos 1 a 5).

1. Crie um serviço Node ("Web Service") apontando para o repositório, na branch **`teste/hospedagem-unica`**.
2. **Comando de build:**
   ```
   npm ci --include=dev && npm run build
   ```
   O `--include=dev` é obrigatório: com `NODE_ENV=production`, o npm pularia as ferramentas que geram o site e criam as tabelas.
3. **Comando de início:**
   ```
   npm run db:migrate -w apps/api && npm start -w apps/api
   ```
4. **Variáveis de ambiente:**

   | Variável | Valor |
   |---|---|
   | `NODE_ENV` | `production` |
   | `HOST` | `0.0.0.0` |
   | `PORT` | a hospedagem costuma definir sozinha |
   | `DATABASE_URL` e `DIRECT_URL` | do Supabase **de teste**, com os parâmetros de `docs/supabase.md` |
   | `JWT_SECRET` | uma chave nova, de 64 caracteres (comando no `.env.example`) |
   | `CORS_ORIGINS` | o endereço do serviço, ex.: `https://aagb-teste.onrender.com` |
   | `COOKIE_SECURE` | `true` |
   | `TRUST_PROXY` | `1` |
   | `WEB_DIST_DIR` | `../web/dist` |
   | `VITE_API_URL` | `/` (usada no build do site) |

5. Publique e abra o endereço do serviço. O painel fica em `/admin`.

## Limites de uma hospedagem gratuita
- O serviço "dorme" sem uso, e o primeiro acesso demora.
- Sem disco permanente, os **PDFs enviados somem** quando o serviço reinicia. O banco fica no Supabase e não se perde.
- Use **só dados fictícios**.

## O que foi verificado
- Testes automáticos de entrega do site, CSP, cache, 404 e tentativa de sair da pasta: `apps/api/test/site.test.ts`.
- **No navegador, no Windows:** site gerado com `VITE_API_URL=/` e servido pela API num endereço só, em modo desenvolvimento. O site abriu sem erro de CSP, o login funcionou e a sessão continuou entre as páginas do painel.
- **Não verificado:** numa hospedagem real, com HTTPS e o Supabase.

**Atenção ao gerar o site pelo Git Bash no Windows:** ele troca `VITE_API_URL=/` por um caminho do Git. Gere pelo PowerShell ou deixe a hospedagem gerar, que é Linux.

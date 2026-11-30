# Hospedagem de teste na Vercel

> **Só para testes**, na branch `teste/hospedagem-unica`. A publicação definitiva ainda vai ser decidida depois do teste.

Na Vercel, o site e a API ficam no **mesmo endereço** (`https://<projeto>.vercel.app`):
- **o site** é servido pela própria Vercel;
- **a API** roda como uma "função", que acorda a cada acesso.

Por isso o login do painel funciona sem domínio próprio.

## O que muda em relação a um servidor comum

| Assunto | Num servidor comum | Na Vercel (esta branch) |
|---|---|---|
| API | fica ligada | acorda a cada acesso (`api/index.mjs` → `apps/api/src/vercel.ts`) |
| PDFs da Transparência | disco (`UPLOAD_DIR`), até 10 MB | **no banco** (`DOCUMENT_STORAGE=database`), **até 4 MB**, por causa do limite de 4,5 MB por envio da Vercel |
| Limpeza da LGPD | temporizador diário na API | **agendador da Vercel**, uma vez por dia, chamando `/api/cron/retencao` com `CRON_SECRET` |
| Segurança das páginas (CSP) | — | definida no `vercel.json`; um teste confere que bate com o `index.html` |

## Passo a passo

### 1. Banco (Supabase de teste)
Esta branch tem uma migração nova (a tabela dos PDFs). Do seu computador, com o `apps/api/.env` apontando para o Supabase de teste, na pasta do projeto:

```bash
npm run db:migrate -w apps/api
```

### 2. Criar o projeto na Vercel
1. Em vercel.com, **Add New → Project** e importe o repositório `SCOLETZERA/aagb-site`.
2. Em **Framework Preset**, deixe **Other**, e em **Root Directory**, a raiz do repositório. O build e as rotas já estão no `vercel.json`.
3. Antes de publicar, preencha as variáveis do passo 3.

### 3. Variáveis de ambiente (Settings → Environment Variables)

| Variável | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Transaction pooler do Supabase de teste, com `?pgbouncer=true&schema=aagb&sslmode=require&connection_limit=1` |
| `DIRECT_URL` | Session pooler, com `?schema=aagb&sslmode=require` |
| `JWT_SECRET` | uma chave nova de 64 caracteres (comando no `.env.example`) |
| `CORS_ORIGINS` | o endereço de produção do projeto, ex.: `https://aagb-teste.vercel.app` |
| `COOKIE_SECURE` | `true` |
| `TRUST_PROXY` | `1` |
| `DOCUMENT_STORAGE` | `database` |
| `CRON_SECRET` | outra chave nova, gerada com o mesmo comando |

`connection_limit=1` é a recomendação do Supabase para funções: cada uma abre só uma conexão.

### 4. Publicar a branch de teste como "produção"
O agendador da Vercel só roda na publicação de **produção**, que por padrão vem da `main`. Em **Settings → Git → Production Branch**, troque para `teste/hospedagem-unica` e publique de novo.

### 5. Testar
- Abra `https://<projeto>.vercel.app`. O painel fica em `/admin`.
- Entre com a conta criada no Supabase de teste (`npm.cmd run user:create …`).
- Faça um pedido pela vitrine, envie um PDF pequeno em **Documentos** e baixe-o pela página Transparência.
- Em **Settings → Cron Jobs**, a rota `/api/cron/retencao` deve aparecer. Dá para rodá-la na hora pelo botão **Run**.

## Se der erro
- **Página em branco ou "Erro interno":** veja **Deployments → (a publicação) → Functions / Logs**. Se aparecer "Configuração inválida", a mensagem diz qual variável falta ou está errada, sem mostrar os valores.
- **Login volta para "sessão expirada":** entre pelo endereço de **produção**, o mesmo de `CORS_ORIGINS`. Endereços de prévia (`…-git-…vercel.app`) são outro endereço e o painel não entra.
- **"Use um esquema próprio" ou erro de banco:** confira os parâmetros dos dois endereços (`docs/supabase.md`).

## Limites (plano gratuito)
- PDFs de até 4 MB.
- A limpeza roda uma vez por dia, em algum momento entre 6h e 7h UTC (3h e 4h em Brasília). Se falhar, a Vercel não tenta de novo; ela roda no dia seguinte.
- O limite de tentativas de login por IP fica na memória de cada "função", então é mais fraco que num servidor comum. Para teste, tudo bem.
- Confira nos termos da Vercel se o plano gratuito, que é de uso pessoal, serve para o site de uma associação.

## O que foi verificado
- **Testes automáticos:**
  - a API respondendo pelo adaptador da Vercel, com acessos ao mesmo tempo;
  - PDFs no banco (enviar, baixar igual, apagar, recusar acima de 4 MB);
  - o agendador (401 sem o segredo, roda com ele);
  - o `vercel.json` (CSP alinhada ao `index.html`, rotas, build e agendador).
- **Simulação local da Vercel**, com o site gerado como na Vercel, as mesmas rotas e cabeçalhos e a mesma função: o painel abriu, o PDF foi enviado, baixado e apagado, o PDF grande foi recusado, a limpeza respondeu e não houve erro de segurança no console.
- **Não verificado:** a Vercel de verdade. Em especial, se ela leva junto para a função as bibliotecas nativas (`bcrypt` e o motor do Prisma). Se a função falhar ao carregar, o log vai dizer qual arquivo faltou.

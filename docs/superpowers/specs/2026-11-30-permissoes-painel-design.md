# Permissões por área no painel

## Por quê
Quem administra o painel quer escolher o que cada pessoa pode fazer, em vez de toda conta poder tudo.
Isso desfaz a decisão anterior de "um único papel" (PR #3), a pedido do usuário em 30/11/2026.

## Abordagens consideradas
- **Caixinhas por área (escolhida).** Cada conta tem uma lista de áreas liberadas. Quem tem a área pode ver, criar, editar e excluir nela.
- Dois papéis prontos (Administrador e Editor): mais simples, mas sem combinações.
- Ver ou editar por área: mais controle, mas dobra as regras e os testes. Fica para depois, se fizer falta.

## As áreas
| Área (no banco) | Nome na tela | O que libera |
|---|---|---|
| `inbox` | Pedidos, serviços e doações | caixa de entrada: listar, mudar situação, apagar dados pessoais |
| `content` | Conteúdo do site | notícias, projetos, parceiros, produtos, serviços, necessidades, doações recebidas |
| `documents` | Documentos | PDFs da Transparência |
| `accounts` | Contas e auditoria | criar, alterar, trocar senha e permissões de contas; ver a auditoria |

O **Resumo** (contagens, sem dados pessoais) continua aberto a toda conta ativa.

## Regras
- A conta guarda `permissions` (lista de áreas). A coluna `role` continua sem uso.
- **Contas que já existem ficam com as quatro áreas** (a migração preenche). O comando `user:create` também dá as quatro.
- **Conta nova:** o formulário mostra as caixinhas. Começam marcadas todas, menos "Contas e auditoria".
- **Editar:** cada conta ganha a ação "Permissões", que abre as caixinhas. Salvar pede a senha confirmada há até 5 minutos, como as outras ações sobre contas.
- Ninguém tira de si mesmo "Contas e auditoria", para não ficar sem ninguém que administre.
- **No servidor:** cada grupo de rotas confere a área, relida do banco a cada requisição (nunca do token). Sem a área, a resposta é 403 "Você não tem permissão para esta área." A mudança vale na hora, sem a pessoa sair.
- **Na tela:** o menu só mostra as áreas liberadas. Quem abrir o endereço de uma área sem permissão vê um aviso, e não a página.
- A auditoria registra a mudança de permissões (`users.update`), sem dados pessoais.

## Testes
- O teste que percorre todas as rotas do painel passa a conferir também que cada rota recusa (403) quem não tem a área dela.
- Testes da API: conta nova com as áreas escolhidas; editar permissões; não tirar de si "Contas"; mudança vale na hora; valores desconhecidos recusados.
- Testes do site: menu e páginas conforme as permissões; caixinhas no formulário.

## Fora do escopo
- "Só ver" por área.
- Permissão por item (por exemplo, só alguns produtos).

## Decisões minhas (pode corrigir)
- Os nomes e o agrupamento das áreas acima.
- Resumo aberto a todos.
- Bloquear tirar de si "Contas e auditoria".

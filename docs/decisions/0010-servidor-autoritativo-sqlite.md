# ADR 0010 — Servidor autoritativo local (Node + SQLite embutido) para o Alpha

- **Status:** Aceito por delegação do usuário (V4 §1 e §22: "não aguarde novas aprovações para desenvolver a infraestrutura"). Revisável: a escolha de produção (hospedagem, banco gerenciado, escala) continua aberta e exige novo ADR antes de qualquer deploy.
- **Data:** 2026-12-08

## Contexto
- A V4 exige contas, inventário persistente, transações auditáveis, idempotência, rate limit, partidas contra NPC e contra outros jogadores, e "funcionalidades críticas conectadas ao banco de dados, não apenas simuladas na interface".
- Até aqui tudo rodava no navegador, com `localStorage`.
- A regra 1 do CLAUDE.md pedia ADR aprovado para a stack. A V4 delega essa aprovação para a infraestrutura.

## Opções
1. **Node (já usado nos testes) + `node:sqlite` embutido + `node:http`, sem dependências novas.**
   - Reaproveita os núcleos puros em TypeScript sem alteração.
   - Roda local; não precisa de rede nem de serviço externo.
2. Postgres + framework web.
   - Mais próximo de produção.
   - Exige serviço externo ou container e novas dependências; nada disso é necessário para provar o Alpha.
3. BaaS (Nakama, PlayFab etc.).
   - Ação externa: contas e serviços de terceiros.
   - Fora do escopo sem pedido explícito.

## Decisão
Opção 1, em `app/server/`, com estes elementos:
- **Migrações versionadas** (`schema_migrations`), aplicadas em ordem e dentro de transação.
- **Contas:**
  - senha com `scrypt` e sal por conta;
  - token de sessão aleatório de 32 bytes, armazenado **só como hash SHA-256**, com expiração.
- **Economia:**
  - o estado autoritativo do núcleo (`EconState`) fica num documento com versão (concorrência otimista);
  - cada comando roda numa transação SQLite;
  - a resposta fica registrada por `(conta, chave de idempotência)` em `commands`.
- **Ledger:** o ledger de dupla entrada continua sendo o do núcleo; `journal` e `audit` ficam espelhados em tabelas append-only para auditoria.
- **Comandos:** comandos **nomeados**, com validação de entrada; nunca há execução de código vindo do cliente.
- **Visão do cliente:** o servidor nunca envia sementes de RNG nem o estado de outros jogadores além do público (anúncios e leilões).
- **Rate limit:** token bucket por IP e por conta.
- **Logs:** estruturados, sem segredos.
- **Combate:** o motor existente roda no servidor; o cliente recebe só `viewFor(side)`, já redigido.

## Consequências
- O Alpha roda localmente com persistência real em arquivo (`app/server/data/riftborn.db`, fora do git).
- **Ainda não é produção:**
  - sem TLS;
  - sem backup externo;
  - um único processo;
  - o documento de estado único limita a escala, aceitável para o Alpha.
  - Tudo isso fica registrado em STATUS_DESENVOLVIMENTO.md.
- **Migração futura:** normalizar `units`, `balances` e `listings` em tabelas próprias quando houver ADR de produção.

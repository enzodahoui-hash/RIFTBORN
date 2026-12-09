# ADR 0012 — Hospedagem do Alpha: app na Vercel e servidor do jogo num host contínuo

- **Status:** Aprovado pelo usuário em 2026-12-09 ("GitHub + Vercel" para o app; "host com servidor contínuo" para o servidor). O provedor do servidor (Railway, Render ou Fly.io) ainda depende de uma conta do usuário. Nada foi publicado.
- **Data:** 2026-12-09

## Contexto
- O usuário pediu um aplicativo web instalável publicado na Vercel.
- O servidor autoritativo (ADR 0010) é um processo Node contínuo. Ele guarda:
  - o mundo econômico em memória, sempre igual ao disco;
  - as partidas ao vivo com cronômetro;
  - um agendador (leilões, cronômetros, limpeza de sessões);
  - o banco SQLite num arquivo.
- As Vercel Functions não têm estado nem disco persistente, então esse processo não roda lá.

## Opções
1. **App (PWA estático) na Vercel + servidor atual num host com processo contínuo e volume persistente** (Railway, Render, Fly.io).
   - Quase nenhuma mudança no servidor.
   - A Vercel repassa `/api/*` ao servidor (mesma origem para o navegador, sem CORS).
2. **Tudo na Vercel:** funções sem estado + Postgres gerenciado (Neon).
   - Exige reescrever a persistência do mundo e o runtime de partidas (estado por requisição, cronômetros via fila/cron).
   - Dias de trabalho e novo risco em código que mexe com valor.
3. **Só o app**, sem servidor. O link instala, mas não deixa jogar.

## Decisão
**Opção 1.**
- **App:** `app/` publicado na Vercel a partir do GitHub (`vercel.json`: build Vite, SPA rewrite que não captura `/api/`, cabeçalhos de segurança, service worker sem cache).
- **Servidor:** `app/Dockerfile` (Node 22, sem dependências npm em tempo de execução).
  - `RIFTBORN_HOST=0.0.0.0`.
  - Banco e backups em `/data`, um volume persistente.
  - Backup automático a cada 6 h, mantendo os 10 mais novos.
  - `npm run restore` restaura com o servidor parado.
- **Ligação:** quando o servidor tiver URL, entra em `vercel.json` a regra `{"source": "/api/(.*)", "destination": "https://<servidor>/api/$1"}` **antes** do SPA rewrite.
- **IP real para limites de login:** `RIFTBORN_PROXY_HOPS` = número de proxies confiáveis (Vercel + balanceador do host). O IP é lido pela direita do `X-Forwarded-For`; sem a variável, vale o IP do socket.

## Consequências
- Continua sendo **Alpha, não produção**:
  - um único processo e um único arquivo SQLite;
  - sem réplica nem teste de carga;
  - backups no mesmo volume (copiar para fora periodicamente).
- **Escalar exige novo ADR:** Postgres e mais de um processo, com estado de partida compartilhado.
- **Seed e contas de teste:** `RIFTBORN_SEED=1` e as contas `alpha1`/`alpha2` **não** devem ser usados no servidor publicado (a senha delas é conhecida, achado V5-4).
- **O que passa a ser público:**
  - nomes e artes provisórias;
  - a marca RIFTBORN, ainda não verificada (CLAUDE.md).

  Cabe ao usuário decidir se o projeto da Vercel fica protegido por senha/login (Deployment Protection) durante o Alpha.
- **Pagamentos:** continuam desligados.

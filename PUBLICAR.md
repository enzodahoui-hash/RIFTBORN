# Como publicar o RIFTBORN Alpha (ADR 0012)

O jogo tem duas partes:
- **o app** (interface instalável), que vai para a **Vercel**;
- **o servidor do jogo** (contas, inventário, partidas), que vai para um **host com processo contínuo**.

Sem o servidor, o app abre e instala, mas o login mostra "Servidor do jogo indisponível".

## 1. Código no GitHub
1. Conecte o GitHub em https://claude.ai/connect-github e instale o app do Claude no repositório.
2. Crie um repositório **privado** vazio (ex.: `riftborn`) e informe `dono/repositório` ao Claude, que faz o push.

## 2. App na Vercel
1. Vercel → *Add New → Project* → importe o repositório.
2. **Root Directory:** `app`. O resto vem do `app/vercel.json`.
3. Ative *Deployment Protection* se quiser o Alpha fechado.
4. Cada commit na branch principal publica uma versão nova.

## 3. Servidor do jogo
Use Railway, Render ou Fly.io com o `app/Dockerfile`:

| Configuração | Valor |
|---|---|
| Diretório de build | `app` |
| Volume persistente | montado em `/data` (1 GB basta no Alpha) |
| Porta | `8787` |
| Variáveis | nenhuma obrigatória; `RIFTBORN_PROXY_HOPS=2` se o tráfego vier pela Vercel e pelo balanceador do host |
| **Não** definir | `RIFTBORN_SEED` (as contas de teste têm senha conhecida) |
| Verificação | `https://<servidor>/api/health` deve responder `{"ok":true,...}` |

## 4. Ligar o app ao servidor
No `app/vercel.json`, acrescente **como primeira regra** de `rewrites`:

```json
{ "source": "/api/(.*)", "destination": "https://<servidor>/api/$1" }
```

Faça o commit. A Vercel publica de novo, e o login passa a funcionar no link.

## Instalar como aplicativo
- **Android/Chrome:** menu → *Instalar app*.
- **iPhone/Safari:** Compartilhar → *Adicionar à Tela de Início*.
- **Desktop (Chrome/Edge):** ícone de instalar na barra de endereço.

## Backups do servidor
- **Automático:** a cada 6 h em `/data/backups`, mantendo os 10 mais novos.
- **Manual:** `npm run backup`.
- **Restaurar** (com o servidor parado): `npm run restore -- /data/backups/<arquivo>.db`.

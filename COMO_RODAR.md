# Como rodar o RIFTBORN (Alpha local)

> Alpha **local** de teste: não é produção, não há pagamentos reais, nada tem valor em dinheiro.
> Tudo fica num banco SQLite no seu computador (`app/server/data/riftborn.db`).

## Requisitos
- **Node.js 22.18 ou mais novo** (o servidor usa o `node:sqlite` embutido e roda TypeScript direto, sem compilação). Testado com Node 22.23.
- Nenhuma outra dependência de sistema.

## Jeito mais rápido: um comando

```bash
cd app
```

```bash
npm install
```

```bash
npm run alpha
```

Isso:
1. cria ou atualiza o banco (migrações só para frente);
2. cria duas contas de teste, só na primeira vez (rodar de novo não duplica nada);
3. sobe o servidor em `127.0.0.1:8787` e o jogo em `127.0.0.1:5173`.

Abra **http://127.0.0.1:5173/** e entre com:

| Usuário | Senha |
|---|---|
| `alpha1` | `riftborn-alpha` |
| `alpha2` | `riftborn-alpha` |

Também dá para criar uma conta nova na tela de login. Conta nova recebe o pacote inicial: 10 personagens, 600 créditos e 1 relicário comum; o relicário do tutorial vem ao terminar a primeira partida.

Para trocar a senha das contas de teste: `RIFTBORN_SEED_PASSWORD=outra-senha npm run alpha` (só vale quando as contas ainda não existem).

`Ctrl+C` para tudo.

## Jeito manual: dois terminais

```bash
npm run server
```

```bash
npm run dev
```

`npm run server` não cria contas de teste; crie a sua na tela de login.

## Testar PvP sozinho
Abra uma segunda janela **anônima** (ou outro navegador), entre com a outra conta e, nas duas, vá em **Batalhar → PvP casual → Entrar na fila**.
Se recarregar a página no meio da partida, a Arena mostra **Retomar partida**.

## Testes
| O quê | Comando (em `app/`) |
|---|---|
| Regras e servidor | `npm run test:combat`, `npm run test:economy`, `npm run test:meta`, `npm run test:riftborn`, `npm run test:server` |
| Fluxo completo no navegador (V5 §1.5) | `npm run test:alpha-e2e` (precisa do Playwright; sobe servidor e cliente sozinho, com banco em memória) |

## Zerar o mundo local
Pare o servidor e apague `app/server/data/riftborn.db*`. **Isso apaga todas as contas e itens** desse banco.

## O que ainda NÃO está ligado ao servidor
Campanha, missões, passe, clãs, torneios, replays e a escada de treino continuam só no navegador. Elas estão rotuladas como **"Local · não ligado ao servidor"** e não concedem créditos nem itens.

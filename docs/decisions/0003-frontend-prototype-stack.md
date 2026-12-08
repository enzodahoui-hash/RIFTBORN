# 0003 — Stack do protótipo de cliente web (escopo restrito)
- Status: **proposto — aguardando aprovação do usuário** (a regra permanente nº 1 exige aprovação; a Etapa 01 pediu um protótipo web executável, então esta escolha foi feita para destravar o trabalho e **vale só para o cliente do protótipo**)
- Data: 2026-12-07
- Substitui parcialmente: 0002 (que continua valendo para servidor, banco, cloud e engine de regras — **nada disso foi escolhido**)

## Contexto
Entregar um protótipo web responsivo (desktop e celular), instalável depois, com efeitos visuais premium em cartas, sem dependências pesadas, com telas em menus (sem mundo aberto). Equipe, orçamento e requisitos de servidor ainda não existem (GDD pendente).

## Opções avaliadas
| Opção | Prós | Contras |
|---|---|---|
| React + bundler | ecossistema enorme | ~45 kB gz de runtime só para a base; mais peso para efeitos por ponteiro |
| **Preact + Vite + TypeScript + CSS puro** | runtime ~4 kB gz; API idêntica ao React (migração barata); CSS com tokens e `container queries` resolve escala das cartas; Vite divide código por tela | ecossistema menor; alguns pacotes React exigem `preact/compat` |
| Engine de jogo (Phaser, Pixi, Godot web) | partículas e cenas nativas | peso alto, UI de menus/acessibilidade pior, decisão de engine pertence ao ADR de stack do jogo |
| WebGL/three.js para cartas | efeitos 3D reais | dependência pesada, custo em celulares fracos; CSS+SVG+Canvas 2D bastaram nos testes |

## Decisão (escopo: somente cliente do protótipo)
- **Preact 11 + TypeScript + Vite 8**, CSS puro com *design tokens* (variáveis CSS). Sem biblioteca de UI, sem biblioteca de animação, sem three.js.
- Roteamento por *hash* próprio (funciona em hospedagem estática e como PWA), carregamento preguiçoso por tela.
- Estado: mini-store próprio com `localStorage` (apenas demonstrativo; **não** é fonte de verdade de nada de valor).
- Efeitos: CSS (camadas, `mix-blend-mode`, máscaras), SVG (molduras, arte placeholder) e Canvas 2D (partículas).
- Fontes: *Big Shoulders Display* e *Barlow* (licença OFL), embutidas localmente — sem requisição a terceiros.
- Áudio: WebAudio sintetizado, sem arquivos de terceiros.

## Consequências
- Reversível: a camada de domínio (`src/domain`), a visão de dados (`CardView`) e os dados demo estão separados da UI; trocar de framework mexe só em `src/ui`, `src/screens`, `src/cards/*.tsx`.
- **Nada aqui decide** servidor, banco, protocolo, regras de combate, anti-cheat ou economia. O "servidor autoritativo" (regra 2) continua sendo requisito futuro; o cliente atual não guarda segredo algum.
- O Card Lab e o Combat Lab só entram no build de desenvolvimento ou com `VITE_ENABLE_LAB=true`. Isso é **conveniência, não segurança**: em produção o servidor precisaria autorizar ferramentas administrativas.
- Riscos: TypeScript 7 e Vite 8 são versões muito recentes (ajustes de `tsconfig` foram necessários: sem `baseUrl`; declarações para CSS de fontes).

## Pendências para aprovação
Usuário confirma (ou veta) Preact/Vite/TS como stack do **cliente**; stack de servidor segue adiada.

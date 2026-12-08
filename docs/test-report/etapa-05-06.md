# Etapas 05 e 06 — Relicários, skins, colecionismo, economia e mercado — relatório de entrega

Data: 2026-12-08 · Ponto de restauração: tag `etapa-05-06-restore` (= commit `c5240a5`, fim da Etapa 02).
Configuração: `econ-0.5.0-exp` · Catálogo: `cat-demo-0.5.0`. **Nada aqui é valor final** (§40).

## 1. O que foi implementado (e em que nível)

| Item | Nível | Onde |
|---|---|---|
| Núcleo econômico puro: ledger de dupla entrada, holds, comandos idempotentes/atômicos, invariantes, auditoria | **Funcional e testado** (sem servidor) | `app/src/economy/ledger.ts` |
| Relicários de recrutamento (5 tiers, regionais, Eclipse por fragmentos e drop raro), abertura em 2 etapas, IVs F/I/T, emissão, histórico | Funcional e testado | `inventory.ts`, `generate.ts`, `tables.ts` |
| Chances públicas por raridade e por personagem (modal + lab) | Funcional | `oddsReport`, `ui.tsx → OddsModal` |
| Aquisição direcionada por fragmentos (proteção sem pity oculto) | Funcional e testado | `craftUnitFromFragments` |
| Relicários cosméticos, inventário cosmético independente, Oficina A/B/C, equipar skins | Funcional e testado | `inventory.ts`, `Workshop.tsx` |
| Edições numeradas com teto, edições vinculadas, acabamentos, padrões determinísticos | Funcional (dados de demonstração) | `catalog.ts` |
| Escassez/inspeção (somente dados existentes, rotulada) | Funcional | `scarcity.ts`, `Gallery.tsx` |
| Mercado: comprar agora, leilões, ordens de compra, trocas diretas, histórico, preço de referência, vendas suspeitas | Funcional e testado **no host local** | `market.ts`, `Market.tsx` |
| Descarte com proteção e confirmação reforçada | Funcional e testado | `discardUnit` |
| Laboratório de Economia (7/30/90/365 d, 6 perfis, taxas 2/5/10%) | Executado (ver §3) | `sim.ts`, `scripts/econ-sim.ts`, `EconLab.tsx` |
| Câmara dos Relicários, sequência de abertura (pular, rápida, variante Eclipse, sem quase-acerto) | Interface funcional, **arte placeholder** | `Relics.tsx`, `Opening.tsx` |
| Sede reformulada (cena com objetos interativos, estado por evento) | Interface funcional, cenário placeholder | `Sede.tsx` |
| Catálogo de assets com estado de aprovação e placeholders rotulados | Funcional | `assets/manifest.ts`, `public/assets/` |

### Somente demonstração (não é produção)
- **Host econômico local** no navegador (`econ-client/host.ts`, localStorage): faz o papel do servidor para demonstrar; **pode ser adulterado** pelo jogador. Todas as telas mostram faixa "DEMONSTRAÇÃO".
- **Negociantes simulados** (3 robôs) que criam anúncios/leilões/ordens e respondem trocas usando as operações reais.
- **Gemas premium** no HUD e "loja premium" do laboratório: simuladas; nenhum pagamento real.
- Fontes de relicários na Câmara ("Derrotar chefão", "Objetivo cosmético" etc.) são botões de demonstração.

## 2. Testes executados (todos rodados nesta sessão)

| Suíte | Comando | Resultado |
|---|---|---|
| Economia (unitários/propriedades) | `npm run test:economy` | **40/40** (38 + 2 de regressão da auditoria) |
| Combate (regressão) | `npm run test:combat` | **56/56** |
| Tipos + build de produção | `npm run build` | OK; bundle sem o laboratório econômico (0 referências) |
| E2E economia, desktop 1440×900 + Pixel 7 | `node tests/economy.mjs` | **54/54**, 0 erros de console (`economy/e2e-economia.txt`) |
| Fluxos existentes | `node tests/flows.mjs` | **30/30** (passo do mercado atualizado ao novo fluxo) |
| Batalha (regressão) | `node tests/battle.mjs` | **22/22** |
| Varredura de rotas × viewports | `node tests/e2e.mjs` | 70 combinações, 0 erros de console, 0 overflow horizontal, 0 controles sem rótulo; 20 alvos de toque pequenos (eram 19 na Etapa 02; o novo é o interruptor de Configurações em tela pequena, 52×28 — tela não alterada nesta etapa, pendente) |

Cobertura do E2E econômico: abrir relicário (3 recompensas, ≥1 personagem, consumo único), **recarregar no meio da animação sem duplicar**, modal de chances versionado, relicários cosméticos → transformação 3→1 sem custo de essência, inventário cosmético, galeria e inspeção de escassez rotulada, proteção bloqueia descarte, descarte, compra direta com histórico, lance com reserva, ordem com reserva/cancelamento, anúncio trava unidade, troca com reinício de confirmações, "Sem dados confiáveis", Sede com 7 objetos, barreira de produção do laboratório, saldos nunca negativos.

Testes **não** realizados: carga/concorrência real em servidor (não há servidor), teste com usuários, leitores de tela reais, dispositivos físicos.

## 3. Simulação econômica (resumo)
Semente 2027, 150 jogadores × 6 perfis, 365 dias, IC95. Relatório completo: `economy/econ-sim.md`.
- Personagens por dia ativo (365 d): Casual 4,7 · Ativo 6,1 · Veterano 6,0 · Colecionador 4,3 · Negociante 5,4 · **Competitivo 11,4 (acima da meta 5–10)**.
- Perfeitos: 0,0246% (k=427, n=1.733.135; IC95 0,0224–0,0271%) — compatível com 1/4.096.
- Míticos (Ativo/ano): 9,6 [9,1–10,2] com §7; 5,1 [4,7–5,4] com alternativa B. **INCONCLUSIVO** sem meta de escassez (Q7).
- Taxas 2/5/10%: removem 120 k / 293 k / 500 k créditos em 365 d; vendas caem 41,8 k → 32,3 k (com elasticidade hipotética).
- Limitações: preços fixos por raridade, comportamento hipotético, catálogo sintético de 45.

## 4. Segurança
Auditoria: `economy/auditoria-seguranca.md` (agente security-specialist / skill game-security-auditor, por leitura de código).
- Nenhuma duplicação de valor explorável no estado atual. Confirmados: reservas em custódia, atomicidade, recusa de opKey com outra entrada, sem conversão premium→créditos, Eclipse não vendável, Oficina sem ciclo lucrativo, trocas reiniciam confirmações, resultado gravado antes da animação.
- **Corrigidos nesta etapa:** A1 (guarda de "já aberto" dentro da transação), B3, B4, B6.
- **Pendentes para o servidor:** C1 (crítico em produção: RNG previsível — exige gerador com chave secreta no servidor), A2 (concessões vinculadas a fatos verificáveis), M2–M4, M9.
- **Pendentes de design:** M1 (proveniência premium em unidades/fragmentos — bloqueia qualquer fonte premium), M5–M8.

## 5. Capturas de tela
`screenshots/etapa-05/` — 19 telas × desktop e mobile: `camara`, `abertura`, `resumo`, `chances`, `oficina`, `oficina-slots`, `oficina-revelacao`, `inventario-cosmetico`, `galeria`, `inspecao-escassez`, `mercado`, `mercado-compra`, `leiloes`, `ordens`, `vender`, `troca`, `historico`, `sede`, `econlab`.

## 6. Registro de decisões aprovadas (pedido das Etapas 05/06)
Tiers e composição dos relicários (§3); fontes sem chaves e sem venda por dinheiro/premium (§4); relicário Eclipse e suas fontes (§5); todos os personagens sorteáveis, 2 etapas, chances consultáveis, sem manipulação (§6); tabela §7 como ponto de partida; relicários regionais das 7 origens (§8); IVs F/I/T 0–15, perfeito 1/4.096 (§9); sem pity oculto (§10); cosméticos separados e independentes da coleção (§11–12); Oficina A/B/C e proibição de "3 iguais = mesma skin" (§13); forja com 3 espaços, pular e efeitos desligáveis (§14); raridade estética ≠ competitiva, edições, acabamentos, padrões (§15–18); skins de Zed bloqueadas até aprovação (§19); escassez sem números inventados (§20); Créditos + Premium só cosmético, sem conversão (§21–22); mercado completo com referência honesta (§23–28); descarte protegido (§30); laboratório com metas 5–10 (§31); segurança autoritativa (§32); 10 personagens da Ordem do Eclipse aprovados (§40).

Hipóteses não aprovadas: `docs/game-design/hipoteses-provisorias.md` (E1–E14). Perguntas: `docs/game-design/open-questions.md` (Q1–Q8). Decisão técnica: ADR 0005.

## 7. Bloqueios e pendências
1. **Material das Etapas 03–04 ausente**: catálogo dos 70 candidatos, os 10 da Ordem do Eclipse, as 7 origens com personagens e a **Full Art aprovada de Zed** não estão no repositório (Q1–Q3). Zed tem entrada no catálogo e placeholder "aprovada — arquivo ausente"; sua identidade visual não foi alterada nem recriada.
2. **Sem servidor autoritativo**: tudo roda no host local. Requer ADR de stack de servidor.
3. **Sem pagamentos** (proibido nesta etapa) e sem regras de monetização premium aprovadas.
4. Arte final: cenas, relicários, molduras, acabamentos, efeitos e áudio são placeholders rotulados.
5. Decisões numéricas: meta de escassez (Q7), excesso do perfil Competitivo (Q8), todos os valores E1–E14.
6. Revisão jurídica de relicários/loot boxes por jurisdição (regra permanente 7) — não feita.

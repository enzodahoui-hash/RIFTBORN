# Relatório da Etapa 02 — motor de combate

Data: 2026-12-08. Ambiente: contêiner Linux, Node 22, Chromium headless (Playwright) com renderização **por software**. Tudo abaixo foi **executado** nesta sessão; o que não foi executado está marcado.

## 1. Ponto de restauração
Repositório git em `/home/user`, tag **`etapa-01-restore`** (commit `f605fa7`) criada antes de qualquer mudança da Etapa 02. Para voltar: `git checkout etapa-01-restore`.

## 2. Resultados dos testes

| Bateria | Comando | Resultado |
|---|---|---|
| Núcleo de combate (unidade + integração) | `npm run test:combat` | **56/56** (~10 s) |
| Tipos | `npx tsc --noEmit` | sem erros |
| Build de produção | `npx vite build` | ok (Arena 50,8 kB / 17,7 kB gzip) |
| Partida completa no navegador (desktop 1366×860 e Pixel 7) | `node tests/battle.mjs` (build de produção) | **22/22** |
| Fluxos funcionais da Etapa 01 (regressão) | `node tests/flows.mjs` (servidor dev) | **30/30** |
| Rotas × viewports (regressão) | `node tests/e2e.mjs` (servidor dev) | **70 combinações, 0 erros de console, 0 estouro horizontal, 0 controles sem rótulo, 0 texto cortado**; 19 alvos de toque pequenos, todos já conhecidos da Etapa 01 (interruptor, “x” do slot, campo da inspeção). FPS headless: arena parada 60, revelação 31 (renderização por software, só limite inferior) |
| Simulação de balanceamento | `npm run sim` (seed 2027) | 11 700 partidas, 408 s; ver `sim/README.md` |

### Cobertura da lista obrigatória (§30)
- **Deck**: 8 válidos; quantidade errada (7 e 9); unidade repetida; personagem repetido com skins/IVs diferentes; limite de estrelas por modo; não possuídos; restrições de modo e indisponíveis; deck inválido não inicia (testes 25–32). Na interface: rejeição por limite (20★) e bloqueio do botão de batalha (battle.mjs).
- **Sorteio**: 4 distintos, todos do deck, registrados; reprodução por semente; distribuição uniforme e **as 70 combinações** (χ² com 70 000 sorteios, semente 2026, abaixo do limite de 1%) (33–36). Battle Lab repete o teste com qualquer semente.
- **Bônus**: 1 carta → inativo; 2, 3, 4 → ativo sem níveis; duas origens ao mesmo tempo; nenhuma; persiste após uso; calculado só pela mão; bloqueio temporário mantém a composição ativa (13, 20, 37–39).
- **Energia**: mínimo 1; zero/negativo/fracionário/acima/reserva rejeitados; máximo da 1ª rodada = 12; sobra na última rodada desempata; recuperação com teto; drenagem respeita a reserva; consumo único e preservação na reconstrução da visão (reconexão simulada) (18–19, 40–44).
- **Combate**: fórmula (8 × 6 = 48); modificadores de poder/ataque/dano; ataques iguais → poder base → iniciativa; nocaute; nocaute simultâneo; 4ª rodada; vida igual → energia → empate; habilidades bloqueadas; proteções; persistentes; probabilísticos; interações simultâneas; reutilização de carta (1–23, 48).
- **Segurança**: escolha secreta oculta; NPC só com a visão redigida; confirmação duplicada, alteração de ação confirmada, fora de ordem e partida errada rejeitados; tempo esgotado e ação automática; adulteração de atributos (campos extras descartados pelo parser); resolução dupla; recompensa dupla; reconexão; atualização de regras no meio da partida (45–53). **Defeito real encontrado e corrigido**: um `actionId` repetido com conteúdo diferente era aceito como reenvio; agora é `DUPLICATE_ACTION`.
- **Invariantes** em 300 partidas com semente: vida/energia nunca negativas, ≤4 rodadas, nenhuma carta reutilizada, resultado coerente com vida/energia (54); replay idêntico (55).
- **Interface**: desktop e celular, seleção de carta e de energia, reserva visível, trava após confirmar, resultado, recompensa concedida uma vez, semente revelada só no fim, "mesma semente" reproduz as mãos, **zero erros de console** (battle.mjs). Efeitos reduzidos: o teste roda com "reduzir movimento" ligado.
- **Não testado automaticamente**: legibilidade em dispositivos físicos, desempenho em GPU real, áudio (só verificação de ausência de erro), leitores de tela.

Observação: `e2e.mjs` regrava `docs/test-report/screenshots/*.png` e `e2e-results.json`; as capturas da raiz agora mostram o estado da Etapa 02 (a tela Batalhar é a configuração da partida real). Capturas específicas desta etapa: `screenshots/etapa-02/`.

## 3. Simulação (resumo; detalhes em `sim/README.md`)
1500 partidas por formato, IA Difícil × Difícil, decks legais aleatórios, Wilson 95%.

| Formato | Nocaute | Empate | Decidido por vida | por energia | Duração estimada* |
|---|---|---|---|---|---|
| Subterrânea 20★ | **inviável**: nenhum deck de 8 personagens distintos cabe em 20★ (mínimo 21★) | | | | |
| Imperial 25★ | ver relatório | ~0,5% | maioria | ~4% | ~55 s |
| Nexus 30★ / Imortais 40★ | praticamente idênticos: o deck mais caro possível custa 31★, então os limites quase não restringem | | | | |

\* modelo de tempo assumido (hipótese P12), não medido com pessoas.

**Escada de dificuldade** (600 partidas por par, assentos alternados): Normal × Fácil 67,0% [63,1–70,6]; Difícil × Normal 57,0% [53,0–60,9]; Especialista × Difícil 54,7% [50,7–58,6]; todos os pares ordenados com limite inferior do IC acima de 50%. **Defeito encontrado pela simulação e corrigido**: na primeira versão o Normal perdia para o Fácil (44,5% [39,7–49,4]) porque a heurística subvalorizava a energia futura (gastava ~11 na 1ª rodada). Pesos recalibrados (`AI_TUNING`, sementes de calibração 77/78/91/92, validação independente na semente 2027).

**Leituras (não são veredito; conteúdo experimental):**
- Raridade/custo funcionam na direção pedida: vitória de rodada sobe com as estrelas da carta (2★ < 3★ < 4★ < 5★).
- **Comuns não ficam irrelevantes pela taxa de partida**: com Mão Leve na mão a vitória de partida é ~44% mesmo com ~17% de vitória de rodada; cartas baratas servem para "entregar" rodadas com 1 de energia. Exatamente por isso a taxa de vitória de rodada sozinha não serve para julgar uma carta.
- **Suspeitos para o balanceamento** (precisam do `balance-specialist`): Kenshi (3★) vence ~81% das rodadas em que é jogado; O Exilado (5★) ~84%; Mão Leve e Dr. Glitch abaixo de 30%.
- Iniciativa decide ~5% das rodadas; desempate por poder base ~1%.
- Personalidades: "agressiva" vence a "equilibrada" (60,7%), "econômica" perde (44,3%): os pesos padrão ainda não são ótimos; personalidade também muda força, não só estilo.

## 4. Real × demonstrativo
| Item | Situação |
|---|---|
| Regras de deck, mão, origens, energia, escolhas secretas, ataque, dano, desempates, 20 passos, máquina de estados, aleatoriedade auditável, versionamento | **Real** (motor + testes) |
| Habilidades/sinergias/bônus e números dos 12 personagens | **Real no motor, valores experimentais** (`r0.2.0-exp`) |
| Partida contra NPC (4 dificuldades, 7 personalidades) | **Real, local/offline** |
| Multiplayer online | **Não existe.** Só contratos (`protocol.ts`) |
| Ação automática por tempo esgotado | Real (regra provisória P9) |
| Recompensas | **Demonstrativas** (valores P11); concessão idempotente real, local |
| IVs, treino, evolução, maestria | Só contratos neutros; "IV de TESTE" rotulado na Battle Lab |
| Battle Lab (calculadora, sorteios, replay, simulação, ranking da IA) | Real, só em desenvolvimento |
| VFX implementados | entrada, seleção iluminada, carga de energia, revelação simultânea, contagem do ataque, faixas de habilidade com a fonte, bloqueios/escudo, impacto com tremor/flash/partículas, números de dano, efeitos pós-rodada (cura/drenagem), finalização por origem (cor e nome da origem), partículas de vitória, botão de pular, modo de efeitos reduzidos |
| VFX **não** implementados | inclinação 3D e paralaxe durante a batalha (existem na coleção), quebra de moldura no combate, mini-cinemáticas, reações do oponente, cinemática de vitória dedicada, finalizações cosméticas de skins raras, animação de finalização distinta por origem (hoje muda só cor/texto) |
| Áudio | reaproveita os efeitos sintetizados da Etapa 01 (entrada, seleção, energia, revelação, impacto, habilidade, bloqueio, nocaute, vitória/derrota) com o controle de volume existente; **nenhum SFX novo** foi produzido |

## 5. Pendências e bloqueios
1. **Arena Subterrânea (20★) inviável** com o elenco atual. Precisa de decisão: mais personagens de 2★ ou outro limite.
2. **Nexus 30★ ≈ Imortais 40★** com 12 personagens: só se diferenciam com elenco maior.
3. Aprovar ou trocar as hipóteses P1–P15 (`docs/game-design/hipoteses-provisorias.md`).
4. Balanceamento dos números experimentais (Kenshi, O Exilado, Mão Leve, Dr. Glitch) — fluxo `balance-specialist` + nova simulação.
5. Multiplayer online: servidor autoritativo, transporte, autenticação, persistência, reconexão real, ledger de recompensas, auditoria `game-security-auditor`. Depende do ADR de stack do servidor.
6. IV/evolução/maestria/XP: fórmulas não definidas (§31).
7. VFX premium restantes e SFX dedicados (lista acima).
8. ADR 0003 (stack do cliente) e ADR 0004 (tecnologia do motor) aguardam aprovação.
9. Saves antigos: decks salvos na Etapa 01 podem ser inválidos agora (o construtor mostra o motivo e oferece "Completar").

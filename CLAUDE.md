# Projeto: Jogo de cartas colecionáveis multiplayer (nome provisório)

## Fase atual
**Etapa 02 (motor de combate).** Por pedido explícito do usuário, o motor de combate foi implementado em `app/src/combat/` (núcleo puro) e integrado ao protótipo (`app/`): regras aprovadas em `docs/game-design/systems/combate.md`, decisão em ADR 0004, hipóteses não aprovadas em `docs/game-design/hipoteses-provisorias.md`. Números de conteúdo são **experimentais** (`r0.2.0-exp`). Continuam **proibidos** sem pedido do usuário: economia, preços, mercado, probabilidades de packs, fórmulas de IV/evolução/XP, ranking e matchmaking. Não há multiplayer online (só partida local contra NPC). Stack do cliente em ADR 0003 (proposto, aguardando aprovação).

## Visão
Jogo de cartas colecionáveis multiplayer, interface em menus (sem mundo aberto), arquitetura modular.
Inspirações (apenas **mecânicas/ideias**; IP original sempre — nomes, arte, textos e layouts próprios):
- Urban Rivals: combate estratégico, energia, blefe, habilidades, decks, mercado.
- Pokémon GO: IVs — cópias do mesmo personagem com perfeição diferente.
- Counter-Strike: raridade estética (desgaste, padrões, acabamentos, edições), escassez, economia virtual.

## Regras permanentes
1. **Stack indefinida.** Não escolher linguagem, engine, banco ou cloud sem ADR em `docs/decisions/` aprovado pelo usuário. Soluções stack-neutras até lá.
2. **Servidor autoritativo.** O cliente é hostil; informação oculta nunca sai do servidor antes da revelação.
3. **Raridade ≠ poder** por padrão. Poder vem de stats base + IVs com teto declarado; qualquer exceção exige ADR.
4. **Valor é segurança.** Moeda/itens: ledger de dupla entrada, idempotência, transações atômicas. Toda mudança que toque valor passa por `game-security-auditor`.
5. **Números exigem evidência.** Afirmações de balanceamento/economia/probabilidade vêm com tamanho de amostra, intervalo de confiança e semente reproduzível; "INCONCLUSIVO" é veredito válido.
6. **Decisões registradas.** Escolhas contestadas → ADR (`docs/decisions/NNNN-titulo.md`). Dúvidas ao usuário → `docs/game-design/open-questions.md`.
7. **Ética e legalidade.** Probabilidades de caixas/packs divulgáveis; sem pay-to-win em modos competitivos por padrão; sem cash-out de dinheiro real sem revisão jurídica; verificar leis por jurisdição com o usuário/advogado — não assumir.
8. **Modularidade.** Núcleo de regras puro e headless; conteúdo como dados versionados; módulos com um único dono de dados (ver `modular-game-architecture`).
9. **Honestidade de relatório.** Nunca afirmar que algo foi testado/instalado sem ter feito; registrar limitações.
10. **Idioma.** Conversa e docs em português (BR); identificadores/código em inglês.

## Mapa do ambiente
- `.claude/skills/` — skills do projeto (personalizadas + de terceiros revisadas). Inventário e licenças: `docs/references/SKILLS.md`.
- `.claude/agents/` — 11 subagentes especializados (ver `docs/references/AGENTS.md`).
- `docs/game-design/` — GDD e especificações de sistemas (começar por `gdd-author`).
- `docs/decisions/` — ADRs. `docs/references/` — fontes, licenças, relatórios.

## Quem faz o quê (evitar duplicação)
creative-director (visão/pilares) · lead-game-designer (GDD, coerência) · combat-designer (regras de duelo) · balance-specialist (números das cartas) · virtual-economist (moedas, raridade, mercado) · art-director · ui-ux-designer · software-architect (módulos, ADRs, stack) · multiplayer-developer (runtime online) · security-specialist · qa-engineer (simulações/testes).

## Fluxo padrão para novo sistema
vision/pilares → `gdd-author` (ficha do sistema) → especialista de domínio → `balance`/`economy` com simulação → `game-security-auditor` → ADR → só então implementação (após ADR de stack).

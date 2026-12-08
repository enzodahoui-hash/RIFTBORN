# Projeto: RIFTBORN — jogo de cartas colecionáveis multiplayer

## Fase atual
**Nome oficial: RIFTBORN** ("Born from Chaos / Nascidos do Caos"; ADR 0006; marca ainda não verificada). Integrado o pacote RIFTBORN v1 (fontes em `docs/game-design/riftborn/`, catálogo de artes em `docs/art/riftborn-integracao.md`): 70 candidatos em 7 origens, só os 10 da Ordem do Eclipse aprovados para lançamento; 34 Full Arts aprovadas servidas, 7 em staging (inclui Zed — não publicar sem conferir a versão), triagem/pranchas nunca importadas. O combate ainda usa os 12 personagens e 6 origens do protótipo (nenhum corresponde aos candidatos; decisão R3 em `open-questions.md`).
Sistemas implementados: motor de combate (`app/src/combat/`, ADR 0004) e economia/relicários/mercado (`app/src/economy/`, ADR 0005) executados por um **host local de demonstração** — **não é economia de produção**, não há servidor nem multiplayer online. Números **experimentais** (`r0.2.0-exp`, `econ-0.5.0-exp`; hipóteses em `docs/game-design/hipoteses-provisorias.md`). Continuam **proibidos** sem pedido do usuário: pagamentos reais, venda de relicários competitivos por dinheiro/premium, conversão premium→créditos, inventar atributos/habilidades de personagens, fórmulas de evolução/XP/treinamento, ranking e matchmaking, guerras territoriais em produção. Stack do cliente em ADR 0003 (proposto).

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

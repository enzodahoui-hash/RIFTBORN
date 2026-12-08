# Projeto: RIFTBORN — jogo de cartas colecionáveis multiplayer

## Fase atual
**Nome oficial: RIFTBORN** ("Born from Chaos / Nascidos do Caos"; ADR 0006; marca ainda não verificada).
- **Arte**
  - Pacote v1 em `docs/game-design/riftborn/` e catálogo em `docs/art/riftborn-integracao.md`.
  - Recortes **V2 provisórios** no catálogo central `app/src/config/assetCatalog.ts`: nunca ampliados nem apresentados como finais.
  - Triagem e pranchas nunca importadas; Zed só depois de conferir a versão (R7).
- **Combate r0.3.0-exp** (ADR 0007)
  - Os 10 da **Ordem do Eclipse** são o elenco oficial jogável, com o bônus do Eclipse.
  - Os 12 personagens e 6 origens do protótipo foram arquivados como **legado**, com os mesmos IDs, sem apagar histórico.
  - Há 7 origens oficiais; só o Eclipse tem elenco.
- **Relicários e efeitos de abertura** (ADR 0008): `RIFTBORN_CATALOG`, efeitos por raridade e apresentação exclusiva de Zed; o resultado é decidido antes da animação.
- **Módulos meta 08–12** (ADR 0009, `app/src/meta/`, `meta-0.1.0-exp`): temporadas/eventos/votações/arquivo, progressão ilimitada e missões acumuláveis, escada ranqueada **de treino local vs NPC**, torneio, replays/espectador, passe e loja **só cosméticos com pagamentos desativados**, clãs (50 membros, cargos personalizados; territórios, guerras e alianças desligados).
- **Execução**
  - Tudo roda num **host local de demonstração**: **não é produção**, não há servidor nem multiplayer online.
  - Números **experimentais** (`r0.3.0-exp`, `econ-0.5.0-exp`, `meta-0.1.0-exp`); hipóteses em `docs/game-design/hipoteses-provisorias.md`, perguntas em `open-questions.md`.
- **V4 (2026-12-08) prevalece sobre o que conflitar** (acompanhamento em `STATUS_DESENVOLVIMENTO.md` e nos demais docs da raiz):
  - Elenco de lançamento = **70 personagens** (10 por origem); limite de 45 revogado. "Dom Marfim" (id `don-marfim`).
  - Atributos/habilidades não aprovados: **propostas provisórias em arquivos de configuração**, marcadas como tal; lore segue sem ser inventado.
  - Liberados por pedido do usuário: progressão de unidades (5 níveis, maestria), servidor/banco/contas, matchmaking e ranking online (ADR 0010+).
- **Continuam proibidos sem pedido do usuário**
  - pagamentos reais fora de sandbox;
  - venda de relicários/personagens/atributos/níveis competitivos por dinheiro ou premium; sorteios pagos; chaves;
  - conversão premium→créditos ou cash-out;
  - fabricação ou venda direta de míticos; revenda de míticos (desativada até decisão);
  - guerras territoriais no lançamento;
  - ações externas irreversíveis (deploy, push, publicação) sem confirmação.
- Stack do cliente em ADR 0003 (proposto).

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

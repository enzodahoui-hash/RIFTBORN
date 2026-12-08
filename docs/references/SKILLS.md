# Inventário de skills (`.claude/skills/`)

Revisão feita em 2026-12-07: leitura de SKILL.md e referências, varredura por padrões suspeitos (curl|sh, eval, base64, exfiltração, injeção de prompt), inventário de scripts. Skills instaladas = **somente Markdown** (arquivos `agents/openai.yaml` de metadados Codex foram removidos). Nenhum script externo foi executado.

## Personalizadas (originais, 29–57 linhas cada)
card-combat-designer · card-balance-specialist · individual-values-system · collectible-rarity-system · virtual-game-economy · marketplace-architect · card-game-ui-designer · multiplayer-game-architect · game-security-auditor · battle-simulation-tester · game-art-director · modular-game-architecture · **gdd-author** (extra, cobre GDD).
Fontes de inspiração (ideias, sem cópia de texto): `fcsouza/agent-skills` game-economy-design (MIT), referências públicas de design de TCG, Pokémon GO IVs, CS floats.

## De terceiros (instaladas sem alterações, salvo nota)
| Skill | Origem (commit) | Licença | Cobre |
|---|---|---|---|
| gamedev-combat-designer | bindaksu/gamedev-skills (1ec60d3) | MIT | matemática de combate, habilidades |
| gamedev-pvp-designer | idem | MIT | matchmaking, rating, temporadas, P2W |
| gamedev-anti-cheat-security | idem | MIT | server authority, fraude, bans |
| gamedev-backend-engineer | idem | MIT | ledger, idempotência, modelagem |
| gamedev-platform-server-architect | idem | MIT | escalabilidade de servidor |
| gamedev-ui-designer / gamedev-ux-designer | idem | MIT | UI/UX desktop e mobile |
| gamedev-game-feel-designer | idem | MIT | animação, partículas, feedback |
| gamedev-monetization-designer | idem | MIT | monetização ética, ofertas |
| gamedev-meta-progression-designer | idem | MIT | progressão, engajamento |
| gamedev-liveops-designer | idem | MIT | temporadas, eventos |
| gamedev-qa-verifier | idem | MIT | QA e verificação |
| gamedev-optimization-compatibility | idem | MIT | performance |
| verifying-turn-based-games | abagames/agentic-gamedev-skills (2941e7b) | MIT | contrato de engine puro, bot ladders |
| evaluating-gameplay-balance | idem | MIT | avaliação de balanceamento por logs |
| card-game | gamedev-skills/awesome-gamedev-agent-skills (38c4a02) | Apache-2.0 | zonas, interpretador de efeitos, testes de shuffle. **Edição local:** linha "Related" trocada por skills do projeto |

Licenças: `docs/references/licenses/`.

## Descartadas
| Candidata | Motivo |
|---|---|
| Donchitos/Claude-Code-Game-Studios (78 skills, 49 agentes, hooks) | MIT, boa qualidade, mas acoplada a hooks/scripts bash, settings.json próprio e foco em engines (Godot/Unity/Unreal); conflita com stack indefinida. Usada só como referência de papéis de agentes |
| anthropics/skills (20) | Apache-2.0/uso geral (docx, pdf, pptx…); nenhuma específica de jogos. `skill-creator` e `frontend-design` já disponíveis globalmente |
| minh190902/gd-skills (19) | MIT; gd-economy-balance inclui scripts Python (não revisados a fundo; regra "×1.2" discutível) e dependem de convenções PROJECT.md próprias; redundantes com as personalizadas |
| ThiagoFdaSLopes/game-dev-skills (7) | MIT; workflow genérico (plan/implement/debug), sem especialização |
| abagames (restante, ~70) | MIT; mini-games arcade/Godot/áudio retrô; fora de escopo. Só 2 aproveitadas |
| bindaksu (restante, ~30) | engines (Unity/Godot/iOS/Android/RN), áudio, narrativa, campanha, nível, localização, simulação idle, etc.; fora de escopo agora (podem ser reavaliadas após ADR de stack) |
| omer-metin/card-game-design | Apache-2.0, mas baseada em persona ("veteran designer"), sem método verificável |
| fcsouza/game-economy-design | MIT, boa e curta, mas redundante com virtual-game-economy (traz boilerplate .ts não instalado) |

## Cobertura das 20 especializações
1 GDD → gdd-author · 2 TCG/CCG → card-game, card-combat-designer · 3 combate por turnos → card-combat-designer, gamedev-combat-designer · 4 habilidades/buffs → card-combat-designer (gramática de habilidades), card-game · 5 balanceamento → card-balance-specialist, evaluating-gameplay-balance · 6 IVs → individual-values-system · 7 probabilidade/raridade → collectible-rarity-system, individual-values-system · 8 economia → virtual-game-economy · 9 mercado/leilão → marketplace-architect · 10 progressão/engajamento saudável → gamedev-meta-progression-designer, gamedev-monetization-designer, gamedev-liveops-designer · 11 UI/UX → card-game-ui-designer, gamedev-ui/ux-designer · 12 direção de arte → game-art-director · 13 animação/game feel → gamedev-game-feel-designer (**parcial**: partículas/shaders dependem da stack) · 14 arquitetura multiplayer → multiplayer-game-architect · 15 matchmaking/competitivo → gamedev-pvp-designer · 16 BD/relacional → gamedev-backend-engineer + esboços em marketplace/IV (**parcial**: sem skill dedicada de modelagem relacional) · 17 segurança → game-security-auditor, gamedev-anti-cheat-security · 18 testes/simulações → battle-simulation-tester, gamedev-qa-verifier, verifying-turn-based-games · 19 performance → gamedev-optimization-compatibility · 20 modularidade → modular-game-architecture, gamedev-platform-server-architect.

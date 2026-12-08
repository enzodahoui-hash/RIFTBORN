# Subagentes (`.claude/agents/`)

| Agente | Dono de | Skills pré-carregadas (campo `skills`) |
|---|---|---|
| creative-director | visão, pilares, originalidade | gdd-author, game-art-director |
| lead-game-designer | GDD, coerência, glossário | gdd-author, card-game, meta-progression, liveops |
| combat-designer | `combat.md` | card-combat-designer, card-game, combat/pvp, verifying-turn-based-games |
| balance-specialist | modelo de balanceamento | card-balance-specialist, evaluating-gameplay-balance, individual-values-system |
| virtual-economist | economia, mercado, raridade | virtual-game-economy, marketplace-architect, collectible-rarity-system, monetization |
| art-director | `art/` | game-art-director, collectible-rarity-system |
| ui-ux-designer | `ui/` | card-game-ui-designer, ui, ux, game-feel |
| software-architect | módulos, ADRs, stack | modular-game-architecture, platform-server, backend, optimization |
| multiplayer-developer | runtime de partidas | multiplayer-game-architect, pvp, verifying-turn-based-games, backend |
| security-specialist | auditorias | game-security-auditor, anti-cheat, marketplace-architect |
| qa-engineer | plano de testes, relatórios de simulação | battle-simulation-tester, verifying-turn-based-games, evaluating-gameplay-balance, qa-verifier |

Cada arquivo define o que o agente **não** faz, para evitar sobreposição. Ferramentas restritas por papel (somente Bash para balance, economist, multiplayer, qa).

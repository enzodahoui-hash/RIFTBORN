# Simulação: deck inicial contra os chefes finais (V5-7)

Comando: `node scripts/boss-sim.ts n=1000 seed=20261209 player=normal` (em `app/`), 432.4 s.
Regras r0.5.0-exp, modo pve-treino. Jogador = IA "normal" com deck sorteado dos 10 personagens iniciais (IV neutro). Chefe = IA "dificil" com deck sorteado do elenco oficial.
Cada semente joga a MESMA partida com e sem a mecânica (mesmos decks e sorteios), para isolar o efeito.

| Região | Chefe | Vitória do jogador com a mecânica (IC 95%) | Sem a mecânica (IC 95%) |
|---|---|---|---|
| ordem-do-eclipse | O Devorador de Ecos | 9.1% (7.5%–11.0%) | 12.0% (10.1%–14.2%) |
| vertice | O Síndico da Ruína | 6.0% (4.7%–7.6%) | 12.0% (10.1%–14.2%) |
| ferrum | Protocolo Abismo | 12.6% (10.7%–14.8%) | 12.0% (10.1%–14.2%) |
| coroa-partida | Regente de Sal | 10.7% (8.9%–12.8%) | 12.0% (10.1%–14.2%) |
| instinto | Colosso da Seiva | 7.6% (6.1%–9.4%) | 12.0% (10.1%–14.2%) |
| veu | A Boca do Vazio | 12.0% (10.1%–14.2%) | 12.0% (10.1%–14.2%) |
| desvio | Maestro dos Trilhos | 7.2% (5.8%–9.0%) | 12.0% (10.1%–14.2%) |

**Limites:** a IA representa o jogador (não há dados de jogadores reais); o deck inicial é o pior caso (sem relicários abertos, sem IV); a IA do chefe não lê escolhas secretas.

# 0001 — Fundação: skills e agentes do projeto
- Status: aceito
- Data: 2026-12-07
## Contexto
Preparar o ambiente antes do GDD, sem decidir stack.
## Decisão
- Skills no escopo do projeto (`.claude/skills/`), preservando as globais do usuário.
- Instalar apenas skills em Markdown puro (sem scripts executáveis), revisadas manualmente, licença permissiva (MIT/Apache-2.0).
- Cobrir lacunas específicas (cartas colecionáveis, IVs, raridade, economia, mercado) com skills originais curtas.
- 11 subagentes com papéis distintos, cada um dono de documentos específicos.
- Não adotar o template Donchitos/Claude-Code-Game-Studios inteiro (49 agentes, hooks, scripts, foco em engines) — conflita com "stack indefinida" e adiciona superfície de execução.
## Consequências
Cobertura boa de design/economia/segurança; lacunas conhecidas em `docs/references/SKILLS.md`.

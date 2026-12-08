# ADR 0011 — Elenco V4 de 70 e propostas provisórias configuráveis

- **Status:** Aceito por delegação do usuário (V4 §3: atributos e habilidades não aprovados viram propostas provisórias equilibradas em arquivos de configuração).
- **Data:** 2026-12-08

## Contexto
A V4 fixa o elenco de lançamento em 70 personagens (10 por origem) e revoga o limite de 45. Só a Ordem do Eclipse tinha atributos e habilidades aprovados.

## Decisão
- Os 60 personagens restantes ganham atributos gerados por um orçamento declarado por raridade e estrelas (`STAR_BUDGET`, `LEAN`, `MIN_POWER` em `app/src/combat/content-v4.ts`), habilidades a partir de modelos, e 6 bônus de origem.
- Tudo é marcado `provisional: true` e exibido como "Proposta provisória".
- O ruleset `r0.4.0-exp` arquiva o `r0.3.0` para replays.
- Lore não é inventado: continua `pendente`.

## Consequências
- Para balancear, basta editar um único arquivo. A simulação de `r0.4.0-exp` (BALANCEAMENTO.md) dá veredito **INCONCLUSIVO** e aponta outliers.
- Qualquer valor aprovado pelo usuário substitui a proposta sem mudar ids.

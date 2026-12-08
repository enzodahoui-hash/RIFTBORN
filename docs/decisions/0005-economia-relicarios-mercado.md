# 0005 — Economia, relicários, cosméticos e mercado: núcleo puro com ledger de dupla entrada
- Status: **aceito quanto às regras** listadas como aprovadas no pedido das Etapas 05/06 (2026-12-08) · **proposto quanto à tecnologia** (segue ADR 0003/0004) · **todos os números são experimentais** (`econ-0.5.0-exp`)
- Data: 2026-12-08

## Contexto
O pedido das Etapas 05/06 (§1–§41) liberou explicitamente economia, preços, mercado e probabilidades — antes proibidos pelo CLAUDE.md — mas declarou que nenhum valor é final (§40). As regras permanentes exigem servidor autoritativo (2), raridade ≠ poder (3), ledger de dupla entrada com idempotência e atomicidade (4), números com evidência (5) e núcleo puro (8). Não existe servidor nem banco aprovado.

## Opções consideradas
1. **Estado econômico dentro das telas** (Preact + localStorage direto). Rápido, mas impossível de auditar e de portar para servidor. Rejeitada.
2. **Núcleo puro em TypeScript** (`app/src/economy/`), comandos determinísticos sobre um estado serializável, ledger de dupla entrada, executado hoje por um **host local de demonstração** e amanhã pelo servidor. Escolhida.
3. **Escolher já backend/banco** (ex.: Postgres + serviço). Bloqueado pela regra 1 (sem ADR de stack de servidor aprovado).

## Decisão
- Todo valor (créditos, essência, fragmentos, unidades, cosméticos, relicários) muda só por comandos `op(opKey, fingerprint, …)`: idempotentes, atômicos (cópia → comando → invariantes → troca), auditados e com lançamentos que somam zero. Só `sys:mint` pode ficar negativo; reservas ficam em contas de custódia.
- Sorteios usam o gerador por contador do motor de combate (`hash32`) com log; o resultado é gravado **antes** da apresentação.
- Moeda premium fica **separada** e contamina por proveniência: nada derivado de premium é negociável ou convertível em créditos. Relicários competitivos não são vendidos por premium nem dinheiro (recusa no núcleo).
- Laboratórios e geradores recusam o ambiente `prod`; a rota do laboratório é excluída do build de produção.
- Configuração e catálogo versionados (`econ-0.5.0-exp`, `cat-demo-0.5.0`) e carimbados em cada item.
- Cliente: o host local (`app/src/econ-client/host.ts`) é rotulado como **DEMONSTRAÇÃO** em toda tela; robôs negociantes simulados usam as mesmas operações reais.

## Consequências
- O mesmo núcleo pode rodar num servidor JS/TS; se outra linguagem for escolhida, os 38 testes servem de especificação.
- No navegador, nada impede adulteração do estado local — **não é economia de produção**.
- O estado é um documento único (`structuredClone` por comando): adequado para demonstração, não para escala. O servidor precisará de transações por linha/agregado, com as mesmas invariantes.
- Decisões em aberto registradas em `docs/game-design/hipoteses-provisorias.md` (E1–E14) e `open-questions.md` (Q1–Q8).

# 0006 — RIFTBORN: marca, catálogo de artes e menu principal
- Status: **aceito** (nome escolhido pelo usuário em 2026-12-08; pacote RIFTBORN v1)
- Data: 2026-12-08

## Contexto
O usuário escolheu oficialmente o nome RIFTBORN ("Born from Chaos / Nascidos do Caos") e enviou o pacote v1: 70 candidatos (7 origens × 10), 34 Full Arts aprovadas, 7 a validar (incluindo Zed), 45 arquivos de triagem/pranchas/referências, GDD consolidado e a referência visual do menu. Nenhum dos 12 personagens jogáveis do protótipo está entre os 70 candidatos.

## Decisões
1. **Marca em configuração central** (`config/brand.ts`), renderizada como texto até existir logo. Identificadores internos (prefixo de armazenamento `conclave.v0.`, nome do pacote npm, repositório) **não** foram renomeados, para não perder dados salvos nem mexer em infraestrutura.
2. **Importação verificável e repetível** (`scripts/import-riftborn.ts`): SHA-256 + dimensões, só `individual_aprovada` vai para a pasta pública; artes a validar ficam fora do público; triagem e pranchas nunca entram.
3. **Sem associação forçada**: como nenhum ID jogável corresponde às novas artes (exceto Zed, ainda em validação), as Full Arts aparecem no **menu** e no **Elenco** (só os 10 aprovados para lançamento), em cartas `FullArtCard` que não inventam atributos. As cartas de combate continuam com o elenco do protótipo até a decisão R3 (`open-questions.md`).
4. **Menu reconstruído em componentes** a partir da referência (sem usar a imagem como fundo clicável), com dados reais; modos indisponíveis aparecem desativados com o motivo; guerras territoriais desativadas.
5. **Tela de auditoria de assets** só em desenvolvimento (rota fora do build de produção).

## Consequências
- O build de produção carrega ~23 MB de artes (originais + variantes). Originais podem ser removidos do público depois, se as variantes bastarem.
- Um build com `VITE_ENABLE_LAB=true` inclui a tela de auditoria e, portanto, as prévias de staging: esse build é interno e não deve ser publicado.
- Trocar o elenco do protótipo pelo RIFTBORN exige atributos/habilidades aprovados (R3–R4) e um ADR de migração de unidades.

# Política de Proveniência e Licenciamento de Arte

**Formato:** estilo ADR, rascunho. **Status:** PROPOSTO (não aprovado). **Dono:** art-director. **Data:** 2026-12-07.
**Aprovações pendentes:** usuário (decisão de política sobre arte gerada por IA), jurídico (consulta externa). Ao ser aprovada, converter em `docs/decisions/NNNN-politica-de-proveniencia-de-arte.md` (usar `0000-template.md`).

## 1. Contexto

O jogo exige IP 100% original (regra permanente 1 do CLAUDE.md e da visão). Cartas são ativos de valor (economia virtual): se um ativo for removido por violação de direitos, o valor dos itens dos jogadores é afetado. Portanto a rastreabilidade de cada arte é uma questão de segurança de valor e de risco legal. A stack permanece indefinida; esta política é independente de tecnologia.

## 2. Estado atual

- Todo ativo visual existente é **placeholder vetorial procedural**, gerado por código/regras internas, sem personagens finais, sem referência a obras de terceiros. Origem: criação interna do projeto. Identificação: todo placeholder deve conter o sufixo `_placeholder` no nome e uma marca visual discreta (ex.: padrão de listras diagonais em um canto) para que nunca seja confundido com arte final.
- Nenhuma arte final, comissionada ou gerada por IA foi adquirida/aprovada até esta data.
- Nenhuma ferramenta de geração de imagens foi executada para produzir os arquivos desta pasta; os prompts em `image-prompts.md` são não testados.
- Limitação: este documento não foi revisado por advogado. Nada aqui é aconselhamento jurídico.

## 3. Decisão proposta (a aprovar)

1. **Placeholders** podem ser usados em desenvolvimento e testes internos. Não podem ir a produção pública nem ser vendidos/trocados como itens de valor.
2. **Arte final** só entra com linha completa de proveniência (secção 6) e status `aprovado`.
3. **Arte comissionada (preferencial para cartas finais de maior destaque)** sob contrato escrito, ver secção 4.
4. **Arte gerada por IA**: permitida **somente** como (a) ideação/moodboard interno, (b) base para arte que passa por intervenção humana substancial. Uso direto de saída de IA como arte final de carta fica **suspenso** até: (i) parecer jurídico sobre direito autoral e registrabilidade na(s) jurisdição(ões) alvo, (ii) revisão das regras das lojas/plataformas, (iii) aprovação do usuário via ADR. Justificativa: a proteção por direito autoral de obras puramente geradas por IA é incerta e varia por país; ativos sem titularidade clara enfraquecem a escassez e o valor.
5. **Terceiros (stock, fontes, texturas, brushes, modelos)**: só com licença que permita uso comercial e em jogos, redistribuição embutida e manutenção da prova de compra.

## 4. Regras para arte comissionada

- Contrato prevê: cessão (ou licença exclusiva, irrevogável, mundial) de direitos patrimoniais para uso comercial em jogo, marketing e derivados; direitos morais conforme a lei aplicável; direito de modificar e criar variantes (skins, recortes de frame break, camadas); garantia de originalidade; **proibição de uso de IA generativa** (ou divulgação obrigatória com especificação das ferramentas); entrega de camadas editáveis (PSD/equivalente) e arquivos de trabalho.
- Briefing usa o modelo do art-director (nome, facção, raridade, papel, composição, paleta, adereços, proibições, variantes, formato, referências, prazo) e a lista "Evitar" da `character-bible.md`.
- Referências enviadas ao artista devem ser internas ou licenciadas; nunca "no estilo de [jogo X]" com imagens de terceiros copiáveis.
- Pagamentos e aceites registrados; guardar versões intermediárias como prova de processo.

## 5. Regras para arte gerada por IA (quando/se permitida)

1. **Ferramenta aprovada**: lista curta de ferramentas com termos de serviço revisados (uso comercial, propriedade da saída, política de treino, indenização). Registrar versão do modelo e data da revisão dos termos.
2. **Sem imagens de terceiros** como entrada (image-to-image, referência de estilo, LoRA, treinamento) sem licença expressa. Nomes de artistas, marcas, franquias ou personagens existentes são proibidos em prompts.
3. **Registro completo**: prompt completo, prompt negativo, seed, parâmetros, modelo/versão, data, operador, todas as iterações escolhidas e descartadas relevantes (mantém prova de processo humano).
4. **Intervenção humana substancial** documentada (redesenho, pintura, composição, correção) por artista identificado.
5. **Checagem de originalidade**: busca reversa de imagem (≥ 2 ferramentas), comparação com a lista "Evitar", e revisão por pessoa diferente do operador. Qualquer similaridade relevante invalida o ativo.
6. **Aprovação de duas pessoas** (art-director + um revisor) para status `final`; consulta jurídica para ativos de tier alto ou capas de edição.
7. **Divulgação**: seguir regras das lojas/plataformas e leis aplicáveis sobre conteúdo gerado por IA; manter o texto de divulgação previsto (decisão do usuário). Não afirmar autoria humana integral se não for verdade.
8. **Sem dados pessoais** do usuário/projeto em prompts ou metadados enviados a serviços externos; usar codinomes neutros.
9. **Reversibilidade**: manter capacidade de substituir arte (camadas separadas e IDs estáveis). Se um ativo for retirado por problema de direitos, a substituição visual não deve alterar IDs, stats, raridade ou serial da carta; política de compensação é decisão da virtual-economist e do usuário.
10. **Arte capada/serializada (edições limitadas)**: nunca com arte de status `temporário` ou IA sem parecer jurídico.

## 6. Campos obrigatórios da linha de rastreio

`asset_id` · `descrição` · `origem` (interno-procedural / comissionado / IA assistida / terceiro) · `autor/fornecedor` · `licença/contrato (ref.)` · `ferramenta + versão` · `prompt/seed (ref. ao registro)` · `data` · `revisor(es)` · `checagem de originalidade (data, método)` · `status` (`placeholder` / `rascunho` / `em revisão` / `final aprovado` / `retirado`) · `temporário ou final` · `observações`.

Regras de manutenção: nenhuma entrada é apagada, só marcada `retirado` com motivo; mudança de status exige data e responsável; auditoria trimestral por amostragem (qa-engineer).

## 7. Tabela de rastreio

Convenção de nomes: `faccao_set_cardid_layer.ext`. Set `s00` = conjunto de placeholders. Em todas as linhas: origem = interno-procedural (vetor gerado por regras); licença = propriedade do projeto (criação interna; sem terceiros); ferramenta/prompt = n.a. (não gerado por IA); sem checagem de originalidade necessária por não representar obra final (a verificar caso evolua).

| Asset (placeholder, full art e frame break) | Origem | Licença | Ferramenta / prompt | Data | Status | Final/Temp. |
|---|---|---|---|---|---|---|
| sindicato_s00_don-capone_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| sindicato_s00_madame-rouge_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| imperio_s00_o-exilado_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| imperio_s00_kenshi_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| submundo_s00_nyx_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| submundo_s00_mao-leve_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| projetozero_s00_dr-glitch_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| projetozero_s00_mk-09_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| selvagens_s00_brutus_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| selvagens_s00_frangolino_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| abismo_s00_mordek_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |
| abismo_s00_vespera_* | Vetor procedural | Interna (projeto) | n.a. / n.a. | 2026-12-07 | placeholder | Temporário |

Nota de honestidade: a data e a origem "vetor procedural" refletem a informação fornecida ao art-director no briefing; os arquivos de placeholder não foram inspecionados por mim nesta tarefa (não há arquivos de imagem em `docs/`). Verificar a existência e os caminhos reais quando a pasta de ativos existir.

Skins (Sobrevivente, Corrompida, Ascendida): 36 linhas a criar quando cada uma for produzida, herdando a política acima. Fontes tipográficas, texturas de acabamento e molduras também exigem linhas próprias (ainda não existem).

## 8. Consequências

- Positivas: prova de direitos para cada ativo, menor risco legal sobre itens de valor, facilidade de auditoria e de retirada.
- Negativas: custo de processo e de comissionamento; atraso do uso direto de IA como arte final.
- Riscos residuais: leis e regras de plataforma mudam; nomes provisórios (Don Capone, Nyx, Kenshi, Brutus) podem conflitar com marcas ou pessoas reais; semelhança involuntária não é eliminada por busca reversa.

## 9. Questões abertas

- **Usuário:** autoriza arte gerada por IA como final em algum tier? Quais jurisdições e plataformas-alvo? Haverá política de divulgação pública?
- **Jurídico (externo):** titularidade e registro de obras com IA; cessão vs. licença para artistas; busca de marcas para nomes; limites de conteúdo adulto.
- **virtual-economist / security-specialist:** procedimento de substituição de arte de itens já emitidos sem afetar valor ou integridade; campos de proveniência no modelo de dados (sem escolher stack).
- **ui-ux-designer:** como exibir créditos/divulgação no jogo.
- **software-architect:** formato e local do registro de proveniência (arquivo versionado como dado, stack-neutro).

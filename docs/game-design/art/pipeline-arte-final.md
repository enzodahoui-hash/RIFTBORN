# Pipeline de arte final das cartas

**Status:** PROPOSTO. Depende da decisão do usuário (secção 3) e da política em `provenance.md`.
**Data:** 2026-12-08.

## 1. Diagnóstico honesto

O usuário pediu arte no nível de *splash art* de jogos AAA: pintura digital, iluminação volumétrica, pose de corpo inteiro e cenário com profundidade.

A arte atual é **vetor procedural desenhado em código**. Hoje ela tem:
- bustos de cabeça grande;
- traço de cartoon;
- 12 personagens.

Isso valida o sistema de cartas (camadas, quebra de moldura, acabamentos, skins), mas **não chega ao nível pedido, por mais que seja polido**. Esse nível exige ilustração de verdade.

## 2. O que foi feito agora (passe de pintura, ainda placeholder)

| Mudança | Onde | Efeito |
|---|---|---|
| Rig de luz por origem (luz principal, contorno, fundo, sombra, tinta, névoa) | `app/src/art/lighting.ts` | Todas as cartas de uma origem contam a mesma "história de luz" |
| Sombreamento de volume (multiply) + luz principal (soft-light) recortados na silhueta | `CharacterArt.tsx` → `PaintPass` | A figura deixa de ser chapada |
| Luz de contorno colorida + halo | filtro `-rim` | Separa a figura do fundo, como em splash art |
| Contorno tingido pela origem (não mais preto puro) | `card.css` | Traço menos "adesivo" |
| Olhos novos (amêndoa, íris com profundidade, dois brilhos, pálpebra pesada) | `characters.tsx` → `Eye` | Os olhos redondos "esbugalhados" desaparecem dos rostos humanos |
| Atmosfera: luz de fundo, feixes de luz, névoa no chão, bokeh, oclusores desfocados | `scenes.tsx` → `Atmos` | Profundidade em três planos |
| Fundo levemente desfocado (profundidade de campo) | `card.css` | A figura é lida primeiro |
| Cache da figura pintada em imagem SVG ("bake") | `CharacterArt.tsx` → `CharLayer` | Recupera o desempenho (ver secção 5) |
| **Encaixe para arte final em imagem** (`RASTER_ART`) | `app/src/art/rasterArt.ts` | Ilustrações reais entram sem mexer no componente de carta |

## 3. Decisão pendente do usuário: como produzir a arte final

| Opção | Qualidade | Custo/tempo | Risco de direitos |
|---|---|---|---|
| **A. Ilustradores comissionados** (contrato com cessão de direitos comerciais) | Máxima, estilo consistente | Maior custo por carta | Baixo, se houver contrato |
| **B. IA como rascunho + pintura/correção por artista humano** | Alta, se o artista finalizar | Médio | Médio: a proteção autoral de saídas de IA é incerta e varia por país; algumas lojas exigem divulgação. Exige ADR aprovado e consulta jurídica |
| **C. Só IA, sem artista** | Inconsistente (mãos, coerência entre cartas) | Baixo | Alto. **Não recomendado** para itens com valor de mercado |
| **D. Manter vetor, redesenhado por um artista** com proporções heroicas | Média-alta, estilizada | Médio | Baixo |

**Recomendação:** A para as cartas de lançamento. B só depois do ADR de proveniência e de revisão jurídica.

## 4. Especificação para quem for ilustrar

- **Tela:** 1500 × 2100 px (5:7), WebP/PNG, sRGB. O master pode ser maior.
- **Camadas:**
  - `char`: figura com fundo transparente, com 12% de folga no topo para a quebra de moldura;
  - `bg`: cenário sem figura;
  - `fg`: opcional, elementos de primeiro plano.
- **Zonas seguras:**
  - rosto no terço superior;
  - 22% inferiores sem detalhe crítico, porque ali ficam a placa de nome e os stats;
  - 6% de margem lateral.
- **Direção:** pose de três quartos ou corpo inteiro, câmera levemente baixa, luz principal mais luz de contorno na cor da origem (ver `lighting.ts`), paleta de 4–5 cores. Prompts e negativos em `image-prompts.md`.
- **Referências de terceiros** (por exemplo, splash arts de outros jogos) servem só como referência de *qualidade, iluminação e acabamento*. É proibido copiar personagem, pose característica, composição, roupa, logotipo ou paleta assinatura.
- **Entrega:** junto com o registro de proveniência (autor, licença ou contrato, data, uso de IA). Sem isso, nada entra em `RASTER_ART`.

## 5. Desempenho (medido)

Chromium headless com renderização por software. Os números servem para comparação relativa, não como afirmação sobre aparelhos reais.

| Desktop, qualidade média | Início | Arena |
|---|---|---|
| Sem o passe de pintura | 42,7 fps | 26,6 fps |
| Passe de pintura ao vivo | 15,9 fps | 14,9 fps |
| Passe de pintura com cache (atual) | 30,8 fps | 18,9 fps |

O custo restante na Arena vem da atmosfera e do desfoque do fundo.

No modo "ultra" a figura é renderizada ao vivo, com as microanimações. No modo "baixo" ela é chapada, sem o passe.

## 6. Limitações conhecidas

- O texto SVG da MK-09 ("09") usa fonte de sistema na versão com cache, porque imagens não carregam web fonts.
- As proporções de cabeça grande não mudaram. Mudá-las exige redesenhar os 12 personagens, o que só vale a pena se a opção D for escolhida.
- Nenhum teste de daltonismo ou de "qual é mais raro" foi refeito depois deste passe.

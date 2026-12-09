# Personagens oficiais sem arte individual aprovada (2026-12-09)

69 de 70 têm Full Art servida (Tostex, Bateria, N-404, Gaspard Carrasco, Aurel, Lótus Carmesim, Seraphina de Ferro, Sir Pato, Valéria da Ponte, Bardo Mudo, Escudeiro Bento, Duquesa Cinza, Aldo da Guarda, Zeca do Trem, Beco, Dona Gilda, Doutor Gambito, Carioca, Nina Faísca, Mano Touro, Rato Branco, Pipa e Velha da Linha recebidas do usuário em 2026-12-09, registro em `app/src/art/userArt.ts`). Os 7 abaixo não têm arte individual em nenhum pacote recebido (v1, V2, V3, V5). Pranchas de triagem e referências de grupo não são importadas (regra do projeto).

Enquanto a arte não chega, a carta mostra só assets já aprovados da origem: fundo da arena da origem + emblema da origem, com o selo **ARTE OFICIAL PENDENTE**. Nada é inventado. Quando o arquivo chegar no kit com `served: true`, a carta troca sozinha (`app/src/art/rasterArt.ts`).

| Origem | Personagens | Qtde |
|---|---|---|
| Ordem do Eclipse | Taro | 1 |
| Ferrum | Estagiário 7 (arquivo pendente; uso do rosto autorizado pelo próprio usuário) | 1 |
| Instinto | Rufus Punho de Pedra, Sapo Sensei, Galo Nervoso, Luma das Flores, Pingo | 5 |

**Taro** tem arquivo no pacote v1, mas o próprio pacote mandou mantê-lo em staging até o conceito reformulado (R2 em `open-questions.md`).

Para corrigir de vez: enviar a Full Art individual de cada personagem (retrato 5:7, sem texto nem moldura, como as 40 já aprovadas).

**Bateria:** integrada em baixa resolução (440x621, sem ampliação). Trocar quando houver versão ≥ 1200 px de largura.

Novas artes do usuário: `app/scripts/add-user-art.sh <id> <origem> <arquivo>` (copia sem ampliar, gera 480/960, guarda o original e registra a procedência).

**Carioca:** a arte mostra o Cristo Redentor (monumento real; direitos de imagem reivindicados pela Arquidiocese do Rio). Antes de uso comercial, gerar de novo sem ele ou obter orientação jurídica.

**Nina Faísca:** o tênis tem uma curva branca parecida com o logotipo de uma marca esportiva. Antes de uso comercial, gerar de novo com `plain unbranded sneakers` ou retocar.


## Atualização 2026-12-09 (lote final)
Entraram Estagiário 7 (rosto do próprio usuário, uso autorizado por ele), Rufus Punho de Pedra, Sapo Sensei, Galo Nervoso,
Luma das Flores e Pingo (Instinto completo), e a versão vertical do Zeca do Trem (1500x2000), que substitui o recorte.
**69 de 70 com arte.** Falta só **Taro** (Ordem do Eclipse), que aguarda o conceito reformulado.
Pendências opcionais: Carioca sem o Cristo Redentor (a nova imagem não chegou como arquivo), Nina sem o tênis com logotipo, Bateria em resolução maior.

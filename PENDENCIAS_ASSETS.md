# RIFTBORN — Pendências de assets

Atualizado em 2026-12-08. Nada aqui bloqueia sistemas independentes: cada tela usa o melhor asset disponível e
marca o que é provisório. Fonte da verdade do catálogo: `app/src/config/assetCatalog.ts` e `app/src/assets/*.generated.ts`.

## Inventário recebido
| Pacote | Conteúdo | Uso no app |
|---|---|---|
| V1 | 86 imagens de personagem (34 aprovadas individualmente, 7 a validar correspondência/versão, 39 a inspecionar, 5 pranchas, 1 conceito alternativo) | 40 servidas; 10 do Eclipse liberadas (`release: aprovado`), 60 candidatas aguardando seleção |
| V2 | 27 recortes (logo, 6 relicários, 7 emblemas de origem, 8 emblemas de ranking, arenas, cenários, mapa conceitual) | Todos catalogados; recortes provisórios exibidos no máximo no tamanho nativo |
| V3 | 7 fundos de arena individuais (Desvio provisório), 8 ícones de recurso (fundo opaco), 13 referências + 5 detalhes | Fundos: menu, mapa e banners; ícones: catalogados (`RESOURCE_ICON`), integração no HUD e no inventário pendente; referências: só em `docs/` |

## Pendentes (não afirmar como finalizados)
| Item | Impacto | Contorno atual |
|---|---|---|
| **Full Arts dos 60 personagens fora do Eclipse**: seleção entre candidatas, 29 sem identificação no V1, 7 em validação | Cartas e coleção | Candidata validada quando a correspondência foi conferida; senão, emblema da origem com "Full Art pendente" |
| Full Art de **Aurel** e **Zeca do Trem** (míticos do menu) | Menu principal | Silhueta nomeada "Full Art pendente" |
| Full Art de **Taro** | Carta | Em validação: placeholder vetorial |
| Logo transparente | Menu e marca | Recorte com fundo preto + `mix-blend-mode: screen` + máscara; slogan em texto (o recorte tem erro de digitação) |
| Molduras isoladas por raridade | Cartas | Molduras vetoriais (SVG) próprias seguindo a direção da ref 02 |
| Baús abertos isolados | Câmara dos Relicários | Arte do baú fechado + efeitos CSS |
| Fundo definitivo de Desvio | Arena e mapa | Recorte provisório da prancha |
| Mapa sem interface | Mapa | Composição a partir dos 7 fundos individuais |
| Ícones de recurso sem fundo | HUD e inventário | Fundo opaco + `screen` sobre painéis escuros |
| **Emblemas de origem divergentes entre referências** | Todas as telas | Recortes V2 mantidos. A ref 05 sugere engrenagem (Ferrum), pata (Instinto) e raio (Desvio); a ref 01 sugere outra coroa para a Coroa Partida. **Decisão do usuário necessária.** |
| Animações, áudio, chefões | Combate, relicários e campanha | Efeitos em CSS/Canvas; áudio sintetizado (WebAudio) existente |
| Verificação da marca RIFTBORN e direitos de "Zed" | Lançamento | Não verificados; ação externa do usuário ou advogado |

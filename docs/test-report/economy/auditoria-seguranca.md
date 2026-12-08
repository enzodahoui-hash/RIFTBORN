# Auditoria de segurança: núcleo econômico (`app/src/economy/`)

- **Data:** 2026-12-08 · **Autor:** security-specialist (skill `game-security-auditor`)
- **Versão auditada:** `econ-0.5.0-exp` (`app/src/economy/tables.ts:41`)
- **Escopo:** `types.ts`, `ledger.ts`, `inventory.ts`, `market.ts`, `tables.ts`, `generate.ts`, `../combat/rng.ts` (hash32, usado pelo `draw`), cliente demo `app/src/econ-client/host.ts` e `Opening.tsx` (para checar near-miss). Fora do escopo: `catalog.ts`, `scarcity.ts`, `sim.ts`, telas (só consultei `Relics.tsx:121` e `Gallery.tsx:94`, porque é ali que o demo expõe funções de concessão).
- **Método:** revisão estática linha a linha com o checklist da skill. Nenhum código foi alterado.
- **Limitação:** **não executei os testes.** Esta sessão não tem shell, então os "38 testes passando" não foram verificados por mim. Os cenários abaixo vêm da leitura do código; não escrevi nem rodei nenhum exploit.

## 1. Ativos e atores

**Ativos:** saldos `credits`, `premium`, `essence`, `essence-premium`, `charFrag:*`, `relicFrag:*` e `event:*`; unidades (IV, serial, patternSeed, acabamento, edição vinculada); cosméticos (skins, fragmentos, proveniência); relicários (fechados e abertos); contadores de edição numerada; escrow de lances e ordens; histórico de vendas e preço de referência; estado do RNG (seed e contador).

**Atores:** jogador honesto; trapaceiro com cliente modificado; operador de fazenda de bots e contas alternativas; golpista em trocas; manipulador de preço (wash trading); insider ou ferramenta de suporte; scheduler.

**Fronteira de confiança:** em produção, toda função exportada pelos módulos `economy/*` passa a ser lógica de servidor. Qualquer parâmetro que vier de requisição do cliente (opKey, ids, preços, critérios, `source`, `tier`, `region`, `version`) é hostil. Hoje o host demo (`host.ts`) roda tudo no navegador. Por isso **nada no demo tem valor nem proteção** (está declarado em `host.ts:1-9`).

## 2. Resumo dos achados

| ID | Sev. | Título | Local |
|---|---|---|---|
| C1 | **Crítico** (produção) | RNG previsível: a seed sai de uma única saída pública (patternSeed + contador) | `ledger.ts:32-45`, `combat/rng.ts:11-20`, `generate.ts:49`, `inventory.ts:117,135`, `types.ts:103` |
| A1 | **Alto** | "Relicário já aberto" é checado **fora** da transação; dentro dela não há guarda (`ALREADY_OPENED` nunca é usado) | `inventory.ts:122-136` |
| A2 | **Alto** | Concessões sem vínculo a um fato autoritativo, sem papel e sem env: `eligibleBattleDrop`, `grantRelic`, `grantBoundEdition` | `inventory.ts:70-81,107-115,234-252`; `Relics.tsx:121`; `Gallery.tsx:94` |
| M1 | Médio | Proveniência premium não se propaga para ativos fungíveis nem para unidades (lavagem latente premium→créditos) | `types.ts:27-38,50-54`; `inventory.ts:49,53,58,77,91,100,111` |
| M2 | Médio | Idempotência: namespace global de opKey e janela podada; o replay re-executa | `ledger.ts:106-121`; `host.ts:79-80` |
| M3 | Médio | A trava do laboratório depende de `env`, um campo mutável do estado; o lab permite `essence-premium` e `event:*` | `inventory.ts:257,311-318`; `types.ts:101`; `host.ts:70` |
| M4 | Médio | Ledger não reconciliável: journal e auditoria truncados; itens sem ledger | `ledger.ts:65,99`; `host.ts:76-78`; `market.ts:44-54` |
| M5 | Médio | Contas relacionadas: `linkGroup` estático; trocas sem checagem de relação, sem hold e sem limite; wash detection só pega ciclo de 2 | `inventory.ts:16-18`; `ledger.ts:103`; `market.ts:77,258-314` |
| M6 | Médio | Preço de referência envenenável no início do bucket | `market.ts:79-85,322-333` |
| M7 | Médio | A tabela de odds aplicada é a da **abertura**, não a da compra ou concessão | `inventory.ts:84-95,131-134` |
| M8 | Médio | Troca: a versão cobre os ids, não os atributos exibidos (skin equipada não vai junto) | `market.ts:27-38,44-54,272-305` |
| M9 | Médio | Host demo: lacunas para chegar a servidor autoritativo | `host.ts` (vários) |
| B1 | Baixo | Travas sem dono: uma troca libera a trava de outra (a recheck final impede dupe) | `market.ts:40-41,269,279,296-298` |
| B2 | Baixo | Anti-snipe sem teto | `market.ts:167` |
| B3 | Baixo | `in` aceita chaves do protótipo (`tier: 'toString'`) | `inventory.ts:74-75` |
| B4 | Baixo | Critérios de ordem não validados (NaN passa como "atende") | `market.ts:201-218` |
| B5 | Baixo | Relicário pode ficar permanentemente inabrível (falha determinística) | `generate.ts:15,89`; `inventory.ts:56` |
| B6 | Baixo | `Number.isInteger` aceita inteiros fora do intervalo seguro | `ledger.ts:55,76`; `market.ts:139,161,218` |
| B7 | Baixo | `op()` devolve referência mutável do cache; clona o estado inteiro por comando | `ledger.ts:111,113` |
| B8 | Baixo | `validateConfig` não cobre o ciclo de créditos nem `perfectMultiplier` | `tables.ts:159-175` |
| B9 | Info | `duplicatePolicy: 'evitar-se-possivel'` faria as odds dependerem do inventário | `generate.ts:97-104` |
| B10 | Baixo | Ordens, anúncios e leilões sem expiração; `sales` sem limite | `market.ts` |

## 3. Achados detalhados

### C1 (Crítico em produção): RNG previsível e seed recuperável a partir de dado público
- **Onde:** `draw()` usa `hash32(seed, counter)` (`ledger.ts:32-45`). `hash32` (`combat/rng.ts:11-20`) é composto só de passos inversíveis: xor-shift e multiplicação por constante ímpar. A seed tem 32 bits e fica no estado (`types.ts:103`). O contador é global e sequencial. `makeUnitSpec` grava `patternSeed = draw(0x7fffffff)` (`generate.ts:49`), que é praticamente a saída crua do hash e fica visível em qualquer unidade (inclusive no mercado). `OpenResult.rng {from,to}` devolve o contador ao chamador (`inventory.ts:117,135`), e `rngLog` registra `n` e o valor.
- **Cenário:** um jogador lê o `patternSeed` de uma unidade recém-aberta e o `rng.from` da própria abertura. Ele inverte o finalizador de `hash32` (no máximo 2 candidatos, porque o módulo é 2^31−1) e obtém `seed = z0 ^ imul(n+1, 0x9e3779b9)`. Com isso consegue prever todas as saídas futuras. Como o contador é global, ele observa a posição atual (pelo `rng.from` de qualquer operação barata) e só abre relicários quando a sequência seguinte dá mítico ou IV perfeito. Se houver uma operação de sorteio barata exposta, ele ainda consegue "queimar" sorteios ruins. Na prática, escolhe o resultado de cada relicário. No demo isso é trivial porque a seed está no `localStorage`; para o demo, aceitável. É **Crítico** se o núcleo for portado ao servidor como está, já que o próprio cabeçalho declara que o módulo "modela o que o servidor faz".
- **Correção (requisito para o dono, software-architect + multiplayer-developer):**
  1. Em produção, cada sorteio usa CSPRNG do servidor, ou HMAC-DRBG/ChaCha20 com chave secreta de ≥256 bits guardada em vault/KMS, nunca persistida junto do estado do jogo.
  2. Derivar por operação (`HMAC(key, opKey‖relicId‖slot)`) em vez de um contador global compartilhado.
  3. `patternSeed` e similares derivados por hash de domínio separado, nunca a saída crua do gerador.
  4. Não devolver `rng`, `rngLog`, `seed` nem `rngCounter` em DTOs para o cliente. Para auditoria, guardar só no servidor (ou usar commit/reveal com a seed revelada depois da rotação da chave).
  - Manter o gerador determinístico atual só para simulação e testes.
- **Teste de regressão:** (a) teste de DTO: a resposta de abertura serializada para o cliente não contém `rng`, `seed`, `rngCounter` nem `rngLog`; (b) teste de que `patternSeed` ≠ saída de `draw` no mesmo índice (derivação separada); (c) teste de que o modo `prod` recusa um gerador não criptográfico (injeção de dependência do RNG).

### A1 (Alto): duplo "abrir relicário" sob concorrência
- **Onde:** `inventory.ts:123-124` faz o fast-path de reconexão lendo `s` **fora** do `op()`. Dentro do comando (`125-136`) não existe `if (r.opened)`. O código `ALREADY_OPENED` existe em `types.ts:122` e nunca é lançado.
- **Cenário:** em JS síncrono não dá para intercalar, então hoje não há exploit no demo. Num servidor com transações concorrentes, que é exatamente o que o módulo pretende modelar, duas requisições com opKeys **diferentes** (cliente modificado) passam pela pré-checagem ao mesmo tempo. As duas entram na transação, sorteiam e materializam recompensas: unidades e créditos em dobro. O segundo `r.opened` sobrescreve o primeiro, e o registro perde a primeira concessão. Duplicação de valor.
- **Correção:** dentro do `op` (ou seja, dentro da transação), `if (r.opened) return resultado gravado` (ou `ALREADY_OPENED`). No banco: atualização condicional `UPDATE relic SET opened… WHERE id=? AND opened IS NULL` com verificação de linhas afetadas, ou lock de linha.
- **Teste:** chamar o comando interno com o relicário já marcado `opened` (por exemplo, exportar o corpo do comando, ou simular a corrida aplicando o comando a duas cópias do mesmo estado e fazendo merge pelo protocolo de versão). Esperar exatamente uma concessão e `fullInvariants` vazio. No servidor: N requisições paralelas com opKeys distintas → 1 concessão.

### A2 (Alto): concessões sem lastro autoritativo
- **Onde:** `eligibleBattleDrop` (`inventory.ts:107-115`) tem fingerprint `('battleDrop', player)`, sem matchId e sem checagem de elegibilidade. Cada opKey nova é um sorteio novo de Eclipse. `grantRelic` (`70-81`) aceita `source` escolhido pelo chamador, e a única restrição é a string `'loja-premium'`. `grantBoundEdition` (`234-252`) consome o teto da edição numerada sem custo e sem direito comprovado. No demo, os botões `Relics.tsx:121` e `Gallery.tsx:94` chamam essas funções diretamente.
- **Cenário:** se essas funções virarem endpoint, ou forem chamadas por qualquer handler que repasse a opKey do cliente, um bot chama `eligibleBattleDrop` em loop com opKeys novas (cerca de 500 chamadas por Eclipse, com chance de 0,2%), ou `grantRelic` infinitamente. O resultado é emissão ilimitada de valor. `grantBoundEdition` permite esgotar uma edição numerada de graça. A guarda "nenhum relicário comprável com premium" é só nominal: um handler de loja premium que passe `source:'evento'` contorna a regra.
- **Correção:** funções de concessão viram internas (sem rota pública). Cada uma exige `sourceRef` (matchId, questId, eventClaimId) validado contra o registro autoritativo (partida liquidada, missão concluída) e opKey **natural** `grant:{source}:{sourceRef}:{player}`, para que a mesma fonte não conceda duas vezes. `eligibleBattleDrop` deve ser chamada só pela liquidação da partida. A edição vinculada exige um direito comprovado (entitlement). A regra "sem relicário competitivo por premium" vira tipo: a API de loja premium não importa `grantRelic`, e há teste de arquitetura que verifica isso.
- **Teste:** `eligibleBattleDrop` com o mesmo matchId e opKeys diferentes → no máximo um sorteio; `grantRelic` sem `sourceRef` válido → erro; teste de dependência garantindo que o módulo de loja premium não referencia `grantRelic` nem `buyRelic`.

### M1 (Médio, latente; bloqueante antes de qualquer fonte premium): taint premium incompleto
- **Onde:** `Unit` não tem `provenance` (`types.ts:27-38`). `materialize` grava `charFrag`, `relicFrag` e unidades sem distinguir premium (`inventory.ts:49,53,58`). Todos os `RelicItem` nascem `'free'` (`77,91,100,111`). O taint só existe em cosméticos e em `essence-premium`.
- **Cenário:** hoje não existe relicário premium, então não há caminho ativo (verificado: `labPremiumCosmetic` só cria `skin`; não existe fragmento premium). No dia em que surgir qualquer fonte premium de relicário, ou um relicário cosmético premium (que tem slot `character`, `generate.ts:84`), o fluxo é: unidade ou fragmentos de personagem sem taint → `craftUnitFromFragments` → `createListing`/`discardUnit` → créditos. Isso é conversão indireta premium→créditos.
- **Correção:** `provenance` em `Unit` e ativos fungíveis separados por proveniência (`charFrag-premium:*`, `relicFrag-premium:*`), com a mesma regra de "consome free primeiro, o resultado herda o taint". `assertTransferable` e `discardUnit(to:'credits')` recusam itens premium. Ou então, por construção, `materialize` recusa qualquer spec fungível ou de unidade com `prov==='premium'` até existir ADR de monetização.
- **Teste:** relicário com `provenance:'premium'` (fixture) → abrir → nenhuma unidade, fragmento ou crédito resultante pode ser listada, leiloada, usada em ordem, trocada ou descartada por créditos.

### M2 (Médio): idempotência com namespace global e janela podada
- **Onde:** `s.processed[opKey]` não tem escopo de ator (`ledger.ts:108-111`). O host poda para 3.000 chaves (`host.ts:79-80`).
- **Cenário:** (a) se as opKeys forem previsíveis em produção (por exemplo `buy-{listingId}`), outro jogador pré-consome a chave e a vítima recebe `IDEMPOTENCY_CONFLICT` (negação de serviço). (b) Depois da poda ou do TTL, um retry atrasado de `buyRelic`/`grantRelic` re-executa e cobra ou concede de novo. Só `openRelic` tem guarda natural (e incompleta, ver A1).
- **Correção:** chave `(actor, opKey)`, opKey validada como UUID, e TTL de idempotência maior que a janela máxima de retry do cliente. Usar chaves naturais (relicId, listingId+buyer, matchId) como segunda barreira nas operações de valor.
- **Teste:** mesmo opKey, atores diferentes → independentes; retry após expirar a janela → recusado pela chave natural.

### M3 (Médio): trava de laboratório frágil
- **Onde:** `labGrant` e `labPremiumCosmetic` checam `d.env` (`inventory.ts:257,313`), que é um campo do próprio estado persistido (`types.ts:101`). `host.ts:70` aceita qualquer estado do storage. `labGrant` só bloqueia `'premium'`, então permite `essence-premium` e `event:*` (`315`). O teste `relics.test.ts:162` só cobre `labGrant` com `credits`.
- **Cenário:** um snapshot restaurado ou migrado com `env:'dev'`, ou um default errado, num servidor de produção faz o lab emitir valor. Funções de lab convivem no mesmo módulo e no mesmo bundle dos comandos de produção.
- **Correção:** o env vem da configuração de deploy, imutável e injetada (não do estado). Funções de lab ficam num módulo separado que não entra no build de produção (teste de bundle). Exigir papel admin com regra de duas pessoas e trilha de auditoria. Ampliar o teste para `labPremiumCosmetic` e para todos os ativos.

### M4 (Médio): ledger não reconciliável
- **Onde:** o journal é truncado em 20.000 entradas (`ledger.ts:65`) e 1.500 no demo (`host.ts:76`); a auditoria em 5.000 e 1.000 (`ledger.ts:99`, `host.ts:78`). `quickInvariants` (`124-137`) só confere a soma dos saldos, não `saldo == Σ journal`. A posse de itens não tem ledger: só `history` dentro do item (`market.ts:44-54`). `fullInvariants` não roda no `op`.
- **Cenário:** um bug que altere `balances` sem postar, ou que poste errado mas balanceado entre duas contas de jogador, passa pelo `quickInvariants`. Depois do truncamento, não há como reconstruir nem detectar o problema. Duplicação de item por bug de posse não deixa rastro externo.
- **Correção:** no servidor, journal append-only com arquivamento; tabela `item_event(item_id, type, from, to, opKey)`; reconciliação periódica `balances == Σ postings` e `owner == último item_event`; alertas de crescimento de oferta.

### M5 (Médio): detecção de contas relacionadas e wash trading fraca
- **Onde:** `linkGroup` só é definido em `registerPlayer` (`inventory.ts:16-18`), e `related()` depende só dele (`ledger.ts:103`). Trocas (`market.ts:258-314`) não chamam `related`, não têm hold para itens recém-adquiridos e não têm limite de frequência. Wash detection: só o vai-e-volta do mesmo item entre as mesmas duas contas em 24 h (`market.ts:77`).
- **Cenário:** uma fazenda de contas alternativas sem `linkGroup` repassa unidades para a conta principal por troca direta (sem créditos, sem fee, sem detecção). Faz shill bidding em leilões com contas não ligadas. Faz ciclo A→B→C→A e escapa da heurística.
- **Correção (multiplayer-developer + virtual-economist):** ligação de contas calculada no servidor (grafo de dispositivo, IP e pagamento) e atualizável; hold de troca para contas novas e itens recém-adquiridos; limites de frequência por conta; detecção de ciclos de N contas; restrição silenciosa conforme a skill anti-cheat.

### M6 (Médio): envenenamento do preço de referência
- **Onde:** `recordSale` usa as primeiras `minSamples` (5) vendas não suspeitas como base (`market.ts:79-85`); `referencePrice` aplica o filtro MAD sobre esse mesmo conjunto (`326-333`).
- **Cenário:** com 5 contas não ligadas, um manipulador faz 5 vendas a 10× o valor num bucket novo, por exemplo uma edição recém-lançada. As vendas honestas seguintes passam a ser marcadas "preço anômalo" e excluídas, e a UI mostra "confiável" com o preço inflado. Isso ancora compradores.
- **Correção:** contar só vendas com contrapartes distintas e contas com idade mínima; limitar a contribuição por conta; exigir dispersão temporal; reavaliar vendas marcadas quando o bucket amadurece, em vez de excluí-las para sempre; mostrar "poucos vendedores distintos".

### M7 (Médio, transparência e possível questão legal): odds da abertura ≠ odds da compra
- **Onde:** `buyRelic` e `grantRelic` não gravam `tableVersion` (`inventory.ts:84-95,70-81`); `openRelic` usa `ctx.cfg` vigente (`131-134`).
- **Cenário:** um jogador compra um Relicário Lendário com a tabela vX (odds divulgadas) e abre depois de uma troca para vY com odds piores.
- **Correção:** gravar a versão da tabela na concessão ou compra e abrir com ela, ou ter uma política publicada de migração. A decisão fica com o virtual-economist e o jurídico (ver o CLAUDE.md, regra 7).

### M8 (Médio): golpe de apresentação na troca
- **Onde:** `assertTransferable` aceita unidade com skin equipada (`market.ts:27-38`), e `moveItem` remove a skin ao transferir (`49`). Os itens de quem ainda não confirmou ficam destravados (`292`). `version` só muda em `setTradeOffer` (`281`).
- **Cenário:** A oferece uma unidade exibida com skin rara equipada. B confirma. A confirma, e B recebe a unidade sem a skin. Variante: depois da confirmação de B, A troca o que está equipado sem incrementar a versão.
- **Correção:** a versão cobre um snapshot (hash) dos atributos exibidos, incluindo `equippedSkin`, `bound`, `level` e `locks`, e a confirmação final compara o hash. Alternativas: travar os itens ao **oferecer**, ou recusar unidades com skin equipada em trocas. A UI deve avisar "skins equipadas não acompanham a unidade" (ui-ux-designer).

### M9 (Médio, apenas demo): o que muda no host para servidor autoritativo
`host.ts` está corretamente rotulado como não seguro. Para produção:
1. **Estado:** sai do `localStorage` (`host.ts:67-82`) e vai para um banco transacional no servidor; `load()` não aceita estado vindo do cliente.
2. **Relógio:** `s.now = Date.now()` do cliente (`104,115`) vira relógio do servidor. Hoje o jogador adianta o relógio e liquida leilões ou dá lances depois do fim.
3. **Identidade:** o `ME='me'` constante (`18`) vira ator autenticado pela sessão. Nenhuma função aceita `player` vindo do payload (anti-IDOR).
4. **Superfície:** os botões demo de `grantRelic`, `grantBoundEdition` e `labGrant` (`36-44`, `Relics.tsx:121`, `Gallery.tsx:94`) não existem em produção (ver A2 e M3).
5. **Bots:** viram processos do servidor com contas marcadas `kind:'bot'`, excluídas do preço de referência e com fundos de origem auditada (hoje vêm de `labGrant`, `42`).
6. **Scheduler:** `tick()` (`113-126`) roda como job no servidor, e o RNG segue C1.
7. **opKey:** `newOpKey` (`89`) está correto; o servidor valida o formato e aplica o escopo por ator (M2). Remover o fallback `Math.random`.
8. **Idempotência:** a poda de `processed` (`79-80`) vira TTL documentado.
9. **Transporte:** TLS, autenticação, limites de frequência por endpoint, validação de esquema de todos os parâmetros.

### Baixos
- **B1** `market.ts:40-41,269`: a trava `'trade'` não tem dono. Modificar a troca T2 chama `releaseTradeLocks` e remove a trava que T1 tinha posto no mesmo item (é possível oferecer o mesmo item em duas trocas antes de confirmar). Verifiquei que a recheck final (`296-298`) e a checagem de dono em `moveItem` (`46`) impedem duplicação. Correção: travas `{kind, refId}`.
- **B2** `market.ts:167`: sem teto de extensões anti-snipe. Correção: teto (por exemplo, máximo de N extensões ou de X minutos no total).
- **B3** `inventory.ts:74-75`: `tier in ctx.cfg.relics` aceita `'toString'`, gerando um relicário sem recompensas. Correção: `Object.hasOwn`.
- **B4** `market.ts:201-218`: critérios não validados. `minIvPct:"abc"` faz a comparação com NaN dar falso, e a ordem aceita qualquer unidade. Correção: esquema estrito com números inteiros e intervalos, e chaves conhecidas.
- **B5** `generate.ts:15,89`; `inventory.ts:56`: um pool vazio (por exemplo, nenhum cosmético `effect` no catálogo) ou `PREMIUM_TAINT` faz o `op` abortar sempre do mesmo jeito, e o relicário fica inabrível. Não há ganho para atacante; é problema de disponibilidade e suporte. Correção: `validateConfig` contra o catálogo e fallback documentado.
- **B6** `ledger.ts:55,76`; `market.ts:139,161,218`: `Number.isSafeInteger` mais teto por ativo. Hoje fica limitado pelo saldo, exceto no lab.
- **B7** `ledger.ts:111`: o replay devolve o objeto do cache (o chamador pode mutá-lo); `structuredClone` do estado inteiro por comando dá custo O(estado). No servidor isso vira transação do banco.
- **B8** `tables.ts:168`: o ciclo de créditos (EV do relicário vs. descarte) só é testado em `relics.test.ts:167` e não entra em `validateConfig`; `perfectMultiplier` e o caminho fragmento→unidade→descarte também ficam de fora. Mover para `validateConfig`, com base em EV.
- **B9** `generate.ts:97-104`: com `'evitar-se-possivel'`, as odds da transformação passam a depender do inventário. Hoje a política é `'permitir'`. Se mudar, é preciso publicar as odds por jogador.
- **B10** `market.ts`: anúncios, ordens (com escrow) e leilões sem expiração; `s.sales` cresce sem limite e `find` é O(n). Definir expiração e índices.

## 4. Verificado como correto (por leitura; testes não executados por mim)
- **Double-spend via holds:** reservas movem créditos para `escrow:<id>` (`ledger.ts:75-95`); `quickInvariants` confere escrow = reserva e acusa escrow órfão. Ordem + lance com o mesmo saldo é recusado (`market.test.ts:148-150`).
- **Atomicidade:** `op()` executa sobre `structuredClone` e só faz commit depois do sucesso e dos invariantes (`ledger.ts:113-120`). Erro no meio não deixa estado parcial.
- **Mesma opKey com payload diferente:** `IDEMPOTENCY_CONFLICT` (`ledger.ts:110`). O fingerprint inclui o ator em todos os comandos com jogador.
- **Sem reroll grátis:** uma operação que falha não avança `rngCounter`, porque o clone é descartado.
- **Moeda premium:** nenhum caminho atual converte premium em créditos. `materialize` recusa créditos de origem premium (`inventory.ts:56`); cosméticos premium não são transferíveis (`market.ts:35`); a Oficina propaga o taint (`inventory.ts:182,195,206`); não existe descarte de cosmético por créditos. Ressalva latente em M1.
- **Relicário competitivo:** Eclipse e cosméticos não são vendidos (`tables.ts:47`, `buyRelic` só debita créditos). Ressalva em A2 (guarda nominal).
- **Ciclos da Oficina:** fragmento→essência (desencantar < ativar, `tables.ts:169-172`); skins não voltam a ser fragmento nem essência; a transformação só consome. Nenhum ciclo lucrativo.
- **Trocas:** qualquer modificação reinicia as confirmações (`market.ts:281`); a confirmação é por versão (`291`); há recheck atômico antes da troca (`296-300`). Ressalvas em M8 e B1.
- **Leilão:** lance próprio e de conta relacionada recusados (`160,163`); lance acima do saldo é impossível (hold); vendedor não cancela com lances. Ressalvas em M5 e B2.
- **Ordem de compra:** critérios rechecados no preenchimento (`248`); ordem do próprio vendedor ou de conta relacionada excluída. Ressalva em B4.
- **Informação oculta e near-miss:** o resultado é calculado e persistido antes de `Opening` montar; as etapas de animação antes da revelação são idênticas para qualquer resultado (só o tier, que já é conhecido, muda o visual); destaque "especial" só no momento da revelação; pular sempre disponível; sem incentivo a abrir mais (`Opening.tsx:1-5,17-19,74-91`). Sorteio sem entrada comportamental (sem pity nem histórico) em `rollRecruitRelic`/`rollCosmeticRelic`. Ressalvas em C1 (previsibilidade) e B9.
- **Edição numerada:** contador atômico no `op`, teto respeitado (`inventory.ts:244-246`). Ressalva em A2 (concessão sem custo).

**Limitação dos testes atuais:** o teste "concurrency" (`market.test.ts:142`) é sequencial. Ele valida a máquina de estados, não concorrência real. Testes paralelos só fazem sentido no servidor.

## 5. Testes a adicionar (Crítico/Alto obrigatórios)
1. C1: DTO de abertura sem `rng`, `seed` nem `rngLog`; `patternSeed` derivado em domínio separado; o env `prod` recusa um RNG não criptográfico.
2. A1: guarda `opened` dentro do comando (abrir duas vezes por caminhos que contornam o fast-path → 1 concessão); no servidor, N aberturas paralelas com opKeys distintas → 1.
3. A2: `eligibleBattleDrop` e `grantRelic` exigem `sourceRef` e são idempotentes por ele; teste de arquitetura: o módulo da loja premium não importa `grantRelic` nem `buyRelic`.
4. M1: fixture de relicário premium → nenhum derivado negociável nem descartável por créditos.
5. M3: `labPremiumCosmetic` e `labGrant` (todos os ativos) recusados em `prod`; o bundle de produção não contém o módulo lab.
6. M8: troca em que a skin equipada ou os atributos mudam depois da confirmação de B → confirmação inválida.

## 6. Decisões propostas (ADR, a registrar com os donos)
- **ADR "RNG de economia em produção":** CSPRNG/HMAC-DRBG com chave em KMS, derivação por operação, sem exposição ao cliente (C1). Dono: software-architect.
- **ADR "Proveniência premium completa":** proveniência em unidades e ativos fungíveis, ou proibição de qualquer fonte premium não cosmética até haver regras de monetização (M1). Dono: virtual-economist.
- **Risco aceito (demo):** o host local é inseguro por definição; vale apenas enquanto não houver valor real nem multiplayer online (M9).

---

## Estado das correções (sessão principal, após esta auditoria)

| Achado | Estado | Verificação |
|---|---|---|
| A1 — "já aberto" fora da transação | **Corrigido**: guarda `ALREADY_OPENED` dentro do comando (`inventory.ts → openRelic`). O atalho de reconexão continua antes do `op()` | Revisão de código; em JS síncrono o caminho não é alcançável por teste sem servidor concorrente |
| B3 — `in` aceita chaves de protótipo | **Corrigido** (`Object.hasOwn`) | teste "grant refuses prototype keys as tiers (audit B3)" |
| B4 — critérios de ordem não validados | **Corrigido** (`assertCriteria` em `market.ts`) | teste "malformed criteria are refused…" |
| B6 — inteiros grandes | **Corrigido** (`Number.isSafeInteger` em `ledger.ts` e `market.ts`) | mesmo teste (preço 2^60 → `BAD_AMOUNT`) |
| C1, A2, M2, M3, M4, M9 | **Pendentes — exigem servidor autoritativo** (RNG com chave secreta, concessões vinculadas a fatos do servidor, idempotência por ator, `env` de deploy, ledger reconciliável). O host atual é demonstração no navegador: qualquer RNG no cliente é observável por definição | — |
| M1 — proveniência premium em unidades/fragmentos | Pendente; **bloqueia qualquer fonte premium futura** | — |
| M5, M6, M7, M8 | Pendentes — decisões de design/economia (virtual-economist, ui-ux-designer) | — |
| B1, B2, B5, B7, B8, B9, B10 | Pendentes (baixo) | — |

Suíte de economia após as correções: `npm run test:economy` → **40/40** (executada pela sessão principal; o agente auditor não tinha shell).

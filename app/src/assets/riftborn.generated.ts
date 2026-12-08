/* GERADO por scripts/import-riftborn.ts — não editar à mão. Fonte: pacote RIFTBORN v1 (personagens.json + assets/manifest.json). */
/* IDs são sugestões do pacote (chaves de catálogo), NÃO IDs do jogo. Raridade/estrelas são PROVISÓRIAS. */
export interface RiftArt { file: string; status: 'individual_aprovada' | 'validar_correspondencia_e_versao'; served: boolean; validated?: { decision: 'promover'; strength: string }; width: number; height: number; sha256: string; source: string }
export interface RiftCandidate { id: string; name: string; origin: string; rarity: string; stars: number | null; release: 'aprovado' | 'selecao_pendente'; artStatus: string; art: RiftArt | null }
export interface RiftUnimported { file: string; status: string; sha256: string; width: number; height: number }
export const RIFT_CANDIDATES: RiftCandidate[] = [
 {
  "id": "zed",
  "name": "Zed",
  "origin": "ordem-do-eclipse",
  "rarity": "Mítica",
  "stars": 5,
  "release": "aprovado",
  "artStatus": "validar_correspondencia_e_versao",
  "art": {
   "file": "ordem-do-eclipse/zed.webp",
   "status": "validar_correspondencia_e_versao",
   "served": true,
   "validated": {
    "decision": "promover",
    "strength": "forte"
   },
   "width": 1122,
   "height": 1402,
   "sha256": "b47c27bfd06ef94fa74820eb475b568b4fe4f7c20e04b1431c34127c7067ffc0",
   "source": "zed_sob_o_eclipse_carmesim.png"
  }
 },
 {
  "id": "kaori",
  "name": "Kaori",
  "origin": "ordem-do-eclipse",
  "rarity": "Lendária",
  "stars": 5,
  "release": "aprovado",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ordem-do-eclipse/kaori.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1122,
   "height": 1402,
   "sha256": "38ddad50581966b807e5e598c9c42d1d6801ec2143038214f8d1a6c391157535",
   "source": "kaori_sob_o_eclipse_carmesim.png"
  }
 },
 {
  "id": "renji",
  "name": "Renji",
  "origin": "ordem-do-eclipse",
  "rarity": "Lendária",
  "stars": 5,
  "release": "aprovado",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ordem-do-eclipse/renji.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1122,
   "height": 1402,
   "sha256": "352e6f666913f683cba2419f79962662047a2e74b2c4a840cbbc27e81a38f490",
   "source": "renji_sob_a_lua_carmesim.png"
  }
 },
 {
  "id": "mestre-shigure",
  "name": "Mestre Shigure",
  "origin": "ordem-do-eclipse",
  "rarity": "Lendária",
  "stars": 5,
  "release": "aprovado",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ordem-do-eclipse/mestre-shigure.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1122,
   "height": 1402,
   "sha256": "41861841d243b63f8ef77cc3ce8fe587172926b3d4c8d2cc3e563b876efb8e69",
   "source": "mestre_shigure_sob_o_eclipse_carmesim.png"
  }
 },
 {
  "id": "oniro",
  "name": "Oniro",
  "origin": "ordem-do-eclipse",
  "rarity": "Épica",
  "stars": 4,
  "release": "aprovado",
  "artStatus": "validar_correspondencia_e_versao",
  "art": {
   "file": "ordem-do-eclipse/oniro.webp",
   "status": "validar_correspondencia_e_versao",
   "served": true,
   "validated": {
    "decision": "promover",
    "strength": "forte"
   },
   "width": 1122,
   "height": 1402,
   "sha256": "45a1533f38228c1153a7622f950730005ae8d4c2d4f4cc2cefec23ed980ba668",
   "source": "executor_do_eclipse_rubro.png"
  }
 },
 {
  "id": "kuro-hana",
  "name": "Kuro Hana",
  "origin": "ordem-do-eclipse",
  "rarity": "Épica",
  "stars": 4,
  "release": "aprovado",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ordem-do-eclipse/kuro-hana.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1122,
   "height": 1402,
   "sha256": "e7e294420b8812a279269c771a82063fdfbd1b54e0c385ddcb86928630afcf8e",
   "source": "assassina_do_veneno_sob_a_lua_rubra.png"
  }
 },
 {
  "id": "rin",
  "name": "Rin",
  "origin": "ordem-do-eclipse",
  "rarity": "Rara",
  "stars": 3,
  "release": "aprovado",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ordem-do-eclipse/rin.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1122,
   "height": 1402,
   "sha256": "5d416b131b07e59533b47b63860c6ba6bf4d0692506bb11a3f29fe3e6968e5b2",
   "source": "rin_sob_a_lua_vermelha.png"
  }
 },
 {
  "id": "jin",
  "name": "Jin",
  "origin": "ordem-do-eclipse",
  "rarity": "Rara",
  "stars": 3,
  "release": "aprovado",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ordem-do-eclipse/jin.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1122,
   "height": 1402,
   "sha256": "e51b33298669d0e830f03f54831863b015df05af865880c17160ff4b96eb0ff5",
   "source": "jin_sob_o_eclipse_rubro.png"
  }
 },
 {
  "id": "karasu",
  "name": "Karasu",
  "origin": "ordem-do-eclipse",
  "rarity": "Incomum",
  "stars": 2,
  "release": "aprovado",
  "artStatus": "validar_correspondencia_e_versao",
  "art": {
   "file": "ordem-do-eclipse/karasu.webp",
   "status": "validar_correspondencia_e_versao",
   "served": true,
   "validated": {
    "decision": "promover",
    "strength": "forte"
   },
   "width": 1122,
   "height": 1402,
   "sha256": "e9d2217db2de19175b4d59678ce6f881a7209a5815c7bd49dda06aa56805ff2f",
   "source": "mensageiro_sob_o_eclipse_rubro.png"
  }
 },
 {
  "id": "taro",
  "name": "Taro",
  "origin": "ordem-do-eclipse",
  "rarity": "Comum",
  "stars": 2,
  "release": "aprovado",
  "artStatus": "validar_correspondencia_e_versao",
  "art": {
   "file": "ordem-do-eclipse/taro.webp",
   "status": "validar_correspondencia_e_versao",
   "served": false,
   "width": 1122,
   "height": 1402,
   "sha256": "4b992077e7df6987868421387ce6c0a7b8ceb9ff3d84ac37a02ab6d9d5581538",
   "source": "aprendiz_da_ordem_sob_a_lua_rubra.png"
  }
 },
 {
  "id": "don-marfim",
  "name": "Don Marfim",
  "origin": "vertice",
  "rarity": "Mítica",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/don-marfim.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "8bfa51858046c2b71535cb5c00287909072bc87a0941f387f98b728b40b2ed9d",
   "source": "dom_marfim_no_trono_do_submundo.png"
  }
 },
 {
  "id": "madame-vespera",
  "name": "Madame Véspera",
  "origin": "vertice",
  "rarity": "Lendária",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/madame-vespera.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "e439ed5e81d1936f168ab19fb5c8dc715cf2928ec443aaf9d395f9a4758b7230",
   "source": "madame_véspera_no_cassino_noir.png"
  }
 },
 {
  "id": "salvatore-zero",
  "name": "Salvatore Zero",
  "origin": "vertice",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/salvatore-zero.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "a8e11e8b50962a3640dd088a3c41b9fbc7d97d9aa21c9c0a1a3ff6a72f0bd5f7",
   "source": "salvatore_zero_sob_a_chuva_neon.png"
  }
 },
 {
  "id": "mimi-navalha",
  "name": "Mimi Navalha",
  "origin": "vertice",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/mimi-navalha.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "96853e8b6d5353d8a9feeff5838bd77fb6a88fa6afb7009b890c5be2e20793d1",
   "source": "mimi_navalha_alfaiataria_noir.png"
  }
 },
 {
  "id": "padre-cobre",
  "name": "Padre Cobre",
  "origin": "vertice",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/padre-cobre.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "162003ef77acbd147365386c4e5c34b30d63b498131fbbfc947b7536ff99d861",
   "source": "padre_cobre_na_capela_dourada.png"
  }
 },
 {
  "id": "nico-dados",
  "name": "Nico Dados",
  "origin": "vertice",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/nico-dados.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "59790ac48508f6ede83bc96db68b901c3904788adc0b1223a80da96d083227e4",
   "source": "nico_dados_o_mestre_dos_dados_dourados.png"
  }
 },
 {
  "id": "o-contador",
  "name": "O Contador",
  "origin": "vertice",
  "rarity": "Incomum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/o-contador.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "a2271b40b70029a95b366c0e8a0bb3c914c4e7bafbc01df97253d3509f55c8d1",
   "source": "o_contador_império_de_números.png"
  }
 },
 {
  "id": "bolota",
  "name": "Bolota",
  "origin": "vertice",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/bolota.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "37acdf9ec12e695c0c413c3f829f2e6029e192a89bc2b2419983aa0b67c9a800",
   "source": "valentão_do_submundo_neón.png"
  }
 },
 {
  "id": "rosa-fumaca",
  "name": "Rosa Fumaça",
  "origin": "vertice",
  "rarity": "Incomum",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/rosa-fumaca.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "7b66865593c751b43f5a837f71bbe2d28a37b480311356aa061fa4e9d0239ed4",
   "source": "rosa_fumaça_no_mercado_neon.png"
  }
 },
 {
  "id": "senhor-troco",
  "name": "Senhor Troco",
  "origin": "vertice",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "vertice/senhor-troco.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1086,
   "height": 1448,
   "sha256": "6837640c70410089d1791b982f2738d3a5c0b766bca4ea83f570bd504e477d23",
   "source": "senhor_troco_e_seus_tesouros.png"
  }
 },
 {
  "id": "omega-13",
  "name": "Ômega-13",
  "origin": "ferrum",
  "rarity": "Mítica",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ferrum/omega-13.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "d9c6dcd3d1bf7f219cc3f176f1a7e84262fcdae10cdf8299e1b715dc811c73c3",
   "source": "a_dramatic_cinematic_comic_book_style_illustration.png"
  }
 },
 {
  "id": "iris-volt",
  "name": "Dra. Íris Volt",
  "origin": "ferrum",
  "rarity": "Lendária",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ferrum/iris-volt.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "bcdb6228bf1cb6abaca82914adebbc6b1085d344e6ec7132d4a445bfb98ef876",
   "source": "a_detailed_cinematic_high_contrast_cyberpunk_sci.png"
  }
 },
 {
  "id": "atlas-de-sucata",
  "name": "Atlas de Sucata",
  "origin": "ferrum",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ferrum/atlas-de-sucata.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1199,
   "height": 1312,
   "sha256": "46729c0bfd0c0b9bc144eab22a4a71667b3d8c6fb18155a38b25b0db742d26e5",
   "source": "a_dramatic_cinematic_ultra_detailed_digital_illu.png"
  }
 },
 {
  "id": "pixel",
  "name": "Pixel",
  "origin": "ferrum",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ferrum/pixel.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "c31b7c686ee8f2b8a4cccc581bf873021129deec750dc608551e0203a5c4d176",
   "source": "a_detailed_cyberpunk_sci_fi_comic_illustration_a.png"
  }
 },
 {
  "id": "capita-ampere",
  "name": "Capitã Ampere",
  "origin": "ferrum",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ferrum/capita-ampere.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "a2f725c3f03ab2173a1d0fc90b70a4148d550fa7624e10636e13540e94bec1bc",
   "source": "a_dramatic_highly_detailed_digital_illustration_c.png"
  }
 },
 {
  "id": "dr-parafuso",
  "name": "Dr. Parafuso",
  "origin": "ferrum",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "ferrum/dr-parafuso.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1199,
   "height": 1312,
   "sha256": "bd764e8de71d8174ef6a81d2e7802402b2305127fde8abf81820c106b107cd6c",
   "source": "detailed_cinematic_comic_book_style_illustration.png"
  }
 },
 {
  "id": "bateria",
  "name": "Bateria",
  "origin": "ferrum",
  "rarity": "Incomum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "tostex",
  "name": "Tostex",
  "origin": "ferrum",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "n-404",
  "name": "N-404",
  "origin": "ferrum",
  "rarity": "Incomum",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "estagiario-7",
  "name": "Estagiário 7",
  "origin": "ferrum",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "aurel",
  "name": "Aurel — Rei Sem Trono",
  "origin": "coroa-partida",
  "rarity": "Mítica",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "seraphina-de-ferro",
  "name": "Seraphina de Ferro",
  "origin": "coroa-partida",
  "rarity": "Lendária",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "gaspard-carrasco",
  "name": "Gaspard Carrasco",
  "origin": "coroa-partida",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "lotus-carmesim",
  "name": "Lótus Carmesim",
  "origin": "coroa-partida",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "sir-pato",
  "name": "Sir Pato",
  "origin": "coroa-partida",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "valeria-da-ponte",
  "name": "Valéria da Ponte",
  "origin": "coroa-partida",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "bardo-mudo",
  "name": "Bardo Mudo",
  "origin": "coroa-partida",
  "rarity": "Incomum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "escudeiro-bento",
  "name": "Escudeiro Bento",
  "origin": "coroa-partida",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "duquesa-cinza",
  "name": "Duquesa Cinza",
  "origin": "coroa-partida",
  "rarity": "Incomum",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "aldo-da-guarda",
  "name": "Aldo da Guarda",
  "origin": "coroa-partida",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "mamut-ancestral",
  "name": "Mamut Ancestral",
  "origin": "instinto",
  "rarity": "Mítica",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "instinto/mamut-ancestral.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "d7ca98b272e3655d4c327a41f5291d418ff822f4b865da69c01e5bec86b57984",
   "source": "epic_comic_style_illustration_of_a_massive_warrior.png"
  }
 },
 {
  "id": "akira-presa-branca",
  "name": "Akira Presa Branca",
  "origin": "instinto",
  "rarity": "Lendária",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "instinto/akira-presa-branca.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "f8010535141ff52e965584315d74817bd3e685ba9f5243dc84c9d1ec0c910224",
   "source": "a_dynamic_detailed_comic_style_illustration_a_fi.png"
  }
 },
 {
  "id": "capitao-croco",
  "name": "Capitão Croco",
  "origin": "instinto",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "instinto/capitao-croco.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "29ce0c87119906ac5d649355963dbeb54261c8d578739a5b154be65c5760c04c",
   "source": "a_detailed_comic_style_illustration_scene_a_dram.png"
  }
 },
 {
  "id": "naja-rubra",
  "name": "Naja Rubra",
  "origin": "instinto",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "instinto/naja-rubra.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "2a9c948eb7b1288d9e19f44c68f3ff8c624137a1156a9fb5d896c1d7d9083e9f",
   "source": "a_highly_detailed_dramatic_comic_book_style_illus.png"
  }
 },
 {
  "id": "rufus-punho-de-pedra",
  "name": "Rufus Punho de Pedra",
  "origin": "instinto",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "javali-jones",
  "name": "Javali Jones",
  "origin": "instinto",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "instinto/javali-jones.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "a7abef775db5ea7d364c30a14a9d5f420c3d725a060b5c1bdd43e40e3db97ae6",
   "source": "a_dramatic_highly_detailed_comic_style_illustrati.png"
  }
 },
 {
  "id": "sapo-sensei",
  "name": "Sapo Sensei",
  "origin": "instinto",
  "rarity": "Incomum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "galo-nervoso",
  "name": "Galo Nervoso",
  "origin": "instinto",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "luma-das-flores",
  "name": "Luma das Flores",
  "origin": "instinto",
  "rarity": "Incomum",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "pingo",
  "name": "Pingo",
  "origin": "instinto",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "nox",
  "name": "Nox — Último Eclipse",
  "origin": "veu",
  "rarity": "Mítica",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "veu/nox.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "8c4a77eb7cb5426e332869063ffda20794316667f793cc19d9cc1a3438675e98",
   "source": "epic_dark_fantasy_illustration_a_towering_otherw.png"
  }
 },
 {
  "id": "morgana-dos-espelhos",
  "name": "Morgana dos Espelhos",
  "origin": "veu",
  "rarity": "Lendária",
  "stars": 5,
  "release": "selecao_pendente",
  "artStatus": "validar_correspondencia_e_versao",
  "art": {
   "file": "veu/morgana-dos-espelhos.webp",
   "status": "validar_correspondencia_e_versao",
   "served": true,
   "validated": {
    "decision": "promover",
    "strength": "fraca — apoiada na aprovação explícita do conceito pelo usuário"
   },
   "width": 1024,
   "height": 1536,
   "sha256": "58c392b4432aafcd26008f1a2e3689ddadd69f358f0f02e0b2aadba12427baa3",
   "source": "a_detailed_comic_style_fantasy_illustration_a_sed.png"
  }
 },
 {
  "id": "homem-da-meia-noite",
  "name": "O Homem da Meia-Noite",
  "origin": "veu",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "validar_correspondencia_e_versao",
  "art": {
   "file": "veu/homem-da-meia-noite.webp",
   "status": "validar_correspondencia_e_versao",
   "served": true,
   "validated": {
    "decision": "promover",
    "strength": "média"
   },
   "width": 1024,
   "height": 1536,
   "sha256": "ffe7e0cab76d6d79011021c5e77a5ee5a3a1862d6914550f9d24cfb611ec2873",
   "source": "comic_book_style_detailed_illustration_a_mysteri.png"
  }
 },
 {
  "id": "incubo-de-vidro",
  "name": "Íncubo de Vidro",
  "origin": "veu",
  "rarity": "Épica",
  "stars": 4,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "veu/incubo-de-vidro.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "d5286c653d6218ebd9b270b6ffa2dfbfdca66098ad867c3995dfc5cbce34d195",
   "source": "a_dramatic_highly_detailed_fantasy_illustration.png"
  }
 },
 {
  "id": "dona-calavera",
  "name": "Dona Calavera",
  "origin": "veu",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "veu/dona-calavera.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "cf35e353c2abc4cefa402b76a9ffa08c78867e0845259f065bc5509f4e775477",
   "source": "a_dramatic_gothic_fantasy_illustration_a_skeletal.png"
  }
 },
 {
  "id": "oswin-ceifador",
  "name": "Oswin Ceifador",
  "origin": "veu",
  "rarity": "Rara",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "veu/oswin-ceifador.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "f6be23b20506fa90f9f8344d7769c54fd94c820f4ce196dd9640a57c3d0b9045",
   "source": "a_dramatic_dark_fantasy_illustration_a_towering_s.png"
  }
 },
 {
  "id": "sombra-9",
  "name": "Sombra nº 9",
  "origin": "veu",
  "rarity": "Incomum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "veu/sombra-9.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "80357820b4dfa498366e512768fe6758773e084384cc592946fca4637cc20d45",
   "source": "a_dark_cinematic_highly_detailed_concept_art_sce.png"
  }
 },
 {
  "id": "fantasminha-bento",
  "name": "Fantasminha Bento",
  "origin": "veu",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "veu/fantasminha-bento.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1024,
   "height": 1536,
   "sha256": "85af75534004c2eaff49235987dfb62f4cc290591a240ce07a38c41eed04fc48",
   "source": "a_detailed_cinematic_fantasy_illustration_a_cute.png"
  }
 },
 {
  "id": "cartomante-cega",
  "name": "A Cartomante Cega",
  "origin": "veu",
  "rarity": "Incomum",
  "stars": 3,
  "release": "selecao_pendente",
  "artStatus": "validar_correspondencia_e_versao",
  "art": {
   "file": "veu/cartomante-cega.webp",
   "status": "validar_correspondencia_e_versao",
   "served": true,
   "validated": {
    "decision": "promover",
    "strength": "média"
   },
   "width": 1024,
   "height": 1536,
   "sha256": "608b126ae9c4064be6ef2c22fe6a956ab00b8c806b8d132a20208bbc1eda03b6",
   "source": "a_dramatic_cinematic_comic_style_illustration_of.png"
  }
 },
 {
  "id": "o-gato-que-volta",
  "name": "O Gato que Volta",
  "origin": "veu",
  "rarity": "Comum",
  "stars": 2,
  "release": "selecao_pendente",
  "artStatus": "individual_aprovada",
  "art": {
   "file": "veu/o-gato-que-volta.webp",
   "status": "individual_aprovada",
   "served": true,
   "width": 1199,
   "height": 1312,
   "sha256": "60ae9b29ba322f508624e66241ec93852091d7e8bea683bc6518644cfeeaafea",
   "source": "a_highly_detailed_cinematic_fantasy_illustration.png"
  }
 },
 {
  "id": "zeca-do-trem",
  "name": "Zeca do Trem",
  "origin": "desvio",
  "rarity": "Mítica",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "beco",
  "name": "Beco",
  "origin": "desvio",
  "rarity": "Lendária",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "dona-gilda",
  "name": "Dona Gilda",
  "origin": "desvio",
  "rarity": "Épica",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "doutor-gambito",
  "name": "Doutor Gambito",
  "origin": "desvio",
  "rarity": "Épica",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "nina-faisca",
  "name": "Nina Faísca",
  "origin": "desvio",
  "rarity": "Rara",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "mano-touro",
  "name": "Mano Touro",
  "origin": "desvio",
  "rarity": "Rara",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "rato-branco",
  "name": "Rato Branco",
  "origin": "desvio",
  "rarity": "Incomum",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "carioca",
  "name": "Carioca",
  "origin": "desvio",
  "rarity": "Incomum",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "velha-da-linha",
  "name": "Velha da Linha",
  "origin": "desvio",
  "rarity": "Comum",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 },
 {
  "id": "pipa",
  "name": "Pipa",
  "origin": "desvio",
  "rarity": "Comum",
  "stars": null,
  "release": "selecao_pendente",
  "artStatus": "full_art_pendente",
  "art": null
 }
];
export const RIFT_NOT_IMPORTED: RiftUnimported[] = [
 {
  "file": "instinto/variante-rinoceronte.webp",
  "status": "conceito_alternativo_nao_associar_automaticamente",
  "sha256": "c4c8efa2c45ad70bad4634b549c7decd3c9cbfe9a3becfe6c294af6538222b06",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "referencias/menu-principal.webp",
  "status": "prancha_nao_usar_como_full_art",
  "sha256": "95a554272d09a27eb6017533f4505bb3c6f6418c3e1504300fee23560da847cc",
  "width": 1672,
  "height": 941
 },
 {
  "file": "referencias/desvio-novo.webp",
  "status": "prancha_nao_usar_como_full_art",
  "sha256": "ba9ed3f2cdfb6b2a54d32b7d0c2a70d4f74f25becfba9b44467273c7a8e0864b",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "referencias/coroa-partida.webp",
  "status": "prancha_nao_usar_como_full_art",
  "sha256": "aaf3abf0e80c9470704dec363ab4c785bee26e340eb0f660eb80f030bd6250b1",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "referencias/ferrum.webp",
  "status": "prancha_nao_usar_como_full_art",
  "sha256": "180372b291f51827bfbe88bf78d3c22497677b093a28694a994424e05a549779",
  "width": 1672,
  "height": 941
 },
 {
  "file": "referencias/ferrum-sem-texto.webp",
  "status": "prancha_nao_usar_como_full_art",
  "sha256": "e82cb6a1268743a7d9ad33477aaa857401f012915d809854d57b03b61c7d8045",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "triagem/a_detailed_cinematic_comic_style_character_sheet.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "9663d1a44795c9b121786f2446de2edfec755da5fd25ff760b5557775093e19f",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "triagem/a_detailed_cinematic_game_art_selection_board_in_p.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "9db3fda9d01af8fae2934632941285eb01231ab56fbfa571541d3258381e2a52",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "triagem/a_detailed_comic_style_illustration_a_dramatic_c.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "156e6e1c9598399bee11e231d97d3c94b3322fae12556550fa43c045abeb4a6b",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "triagem/a_detailed_polished_ui_concept_sheet_for_a_fantasy.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "45400f411ef1199b01cb76d94e5c1c7df8b2c6294bb833c82ad38b8e4c013029",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "triagem/a_detailed_ui_concept_art_sheet_in_a_polished_game.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "7ffd7f45cf3f9812a42254e483c7b916e1af8754ebf1804269426a1e2aed1263",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "triagem/a_detailed_ui_screenshot_a_dark_ornate_cinemati.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "f62ced73a2dc170ca4eb37edfaf59417ada6dbd52b87b174e9c31447fdd7365b",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "triagem/a_dramatic_cinematic_ultra_detailed_digital_illu.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "0d9c9a5d572b76bcfcb0b269320b11e4ba0d4a255160871148c507f81938ee12",
  "width": 1199,
  "height": 1312
 },
 {
  "file": "triagem/a_dramatic_comic_book_style_illustration_a_sinist.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "99844e9755aaa7b6f838ef15470a6251a97dcf42fdede5a1adc305d971bca1b4",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "triagem/a_dramatic_comic_style_illustration_of_a_sinister.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "17f2db1e544d4348819121dc357e8c1fab14cbac4b6a140551c465b8a6fda0d8",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "triagem/a_dramatic_detailed_comic_style_illustration_a_s.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "45e54e4288ae37bee559cce5fe6cdf1ef9b5cf5aa3bf7e339169276cffb0f441",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "triagem/a_dramatic_detailed_comic_style_illustration_of_a.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "e079b31f5d3d2d5353eebc97ce321e8c8d84ab484ed342bfed01fe1f893b8588",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "triagem/a_dramatic_detailed_high_fidelity_digital_paintin.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "12d3769c413576122daa7d8bed976f5a0c617adfba6706d225bff94decfdb4ea",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/a_dramatic_highly_detailed_cinematic_digital_illu.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "27d346868167f0742c62417d2561ffa074d796765d71c9e1ad87e446543ab2d6",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/a_dramatic_highly_detailed_digital_illustration_c.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "a26b2739a9dd20bf765368cbed1fc033e4f0a38fe5c3ca6a84105fc9dd3f92f9",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "triagem/a_dramatic_highly_detailed_fantasy_anime_style_il.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "48cc270f5eceb92846ba5a736b96c859d9f044d3d4e52f32316e8bd150c64f2a",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/a_highly_detailed_cinematic_anime_style_illustrat.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "5301005107c2efefd63a3bf975c892251866323ee06a24bc6a9c3bd1b734aec7",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/a_highly_detailed_cinematic_dark_fantasy_illustra.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "bd1728ba3a65e8769ad1c5572e755985fb5251525a45681531debad48feb08e1",
  "width": 1079,
  "height": 1458
 },
 {
  "file": "triagem/a_highly_detailed_cinematic_fantasy_digital_painti.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "e0a9fbbe46308da359ba6e031dee0dcf9d3c489964bb872cb1ec7c2747ea868d",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/a_highly_detailed_cinematic_infographic_poster_for.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "7150ac14eef245d7cbb72f5221670677186f6fc6060a7e099fa4163359d65c9c",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "triagem/a_highly_detailed_dramatic_comic_style_illustrati.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "3cedfb504eece8954a8883a5d1e99ce262d63f240bbbc18ef22a89bf6128cf55",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "triagem/a_polished_detailed_concept_art_design_sheet_ui_f.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "2c252679a9ab3803e636962af030f7f730f8726aff66f7c61e3ef0e725d3c2fe",
  "width": 1536,
  "height": 1024
 },
 {
  "file": "triagem/comic_style_fantasy_illustration_a_sinister_eleg.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "9bb98b037b34efe1b60438d187c9e99c25afaca45dcecbc20076b6534672af40",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "triagem/dona_gambiarra_no_ferro_velho_neon.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "da51474ea80b6a74d85c3a8bb181933cdf688b8760316734a082402be07bbc79",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/dramatic_fantasy_comic_style_illustration_a_myst.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "8f293c366cd526afc05e1ed2e828672419d10e60965cbb25fede5948041415ac",
  "width": 1024,
  "height": 1536
 },
 {
  "file": "triagem/eletricista_do_caos_neon.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "77a2331be9e570cfa7fadcdb9e67080b17ee78b718b4c63e39f5aad1fb1e94d6",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/guardiao_do_metro_glitchado.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "dbb80b7c19198b5e2eecd58dc9c01a4a24bff9f9f88eaa784010eb75537c8969",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/hacker_futurista_e_enxame_de_bugs_neon.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "0b6af9212ae487ad6b2fec5a012111bc56645ffcbaef3646ffede706553fe95b",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/image(20261208-123605).webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "5046b06e09fcc5d8ef265ec88f412d07d4c449f8983aad693c803ce7a38166d5",
  "width": 1920,
  "height": 1098
 },
 {
  "file": "triagem/imagegen.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "206f54a50404160cf6b2aa5fe97177a6cbec8f757ad9399916b2338910e8d7cc",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/ladrao_elastico_no_tunel_neon.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "03a6f4f6a0248f17bbbcc9ab75f3539a58312e46d46a7fbd7fa37f0be599d076",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/menu_das_sombras_na_ilha_lunar.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "ac456b9cbbde6dd9a2fca5ca801d27788684665ef538a4fd64879eea065d896f",
  "width": 1672,
  "height": 941
 },
 {
  "file": "triagem/ninja_eclipse_no_templo_montanhoso.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "623120ce389150cd3e01b36d78365a7340f7bee9bd850e8b5c271953fddaacf8",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/painel_de_aprovacao_personagens_desvio.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "e7231cd446807c1022ae2651db7827aa62d373ae38370ea35497cbdcbd0a735a",
  "width": 1448,
  "height": 1086
 },
 {
  "file": "triagem/pino_o_robo_grafiteiro_neon.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "ec8626025aae0b8954d8393c9b30ee875cb5f3d37f9f6756d6711cae1d01685d",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/sirene_404_no_palco_neon_abandonado.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "f61858372854c53969923e0ee6f32b9439fd09757d858bc48e68022baefe559a",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/soberano_cibernetico_das_ondas_neon.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "206f54a50404160cf6b2aa5fe97177a6cbec8f757ad9399916b2338910e8d7cc",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/turbo_chama_em_alta_velocidade.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "4762975dc8d4060506530c537e6eb4226785886e9cfa4dedf4838e244cf73426",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/vanda_vhs_rainha_do_neon_glitch.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "50812a05526fc8794de113f1ce1725ba74e6c5959c07f50ae14eedc9fc6cf8c6",
  "width": 1086,
  "height": 1448
 },
 {
  "file": "triagem/wide_cinematic_highly_detailed_game_universe_sho.webp",
  "status": "nao_associar_sem_inspecao",
  "sha256": "6e00f8554424ddbfa836b307b98e1b1541b57ed135b5d8876a6342afeab635a2",
  "width": 1536,
  "height": 1024
 }
];

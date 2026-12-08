/* GERADO por scripts/import-riftborn-v3.ts — não editar à mão. Fonte: pacote RIFTBORN V3 (manifest-v3.json). */
/* arenas: fundos individuais (Desvio = recorte provisório). recursos: recortes provisórios com fundo opaco. Não ampliar. */
export type V3Kind = 'arenaBg' | 'resource';
export interface V3Asset { id: string; kind: V3Kind; file: string; width: number; height: number; sha256: string; status: 'fundo_individual' | 'recorte_provisorio' | 'recorte_provisorio_fundo_opaco'; source: string }
export const V3_ASSETS: V3Asset[] = [
 {
  "id": "arena3-eclipse",
  "kind": "arenaBg",
  "file": "arenas/eclipse.webp",
  "width": 1672,
  "height": 941,
  "sha256": "3af8d3f9967f4baa3122111eaaf50ab792cae9786dc64310e253e2a0b2a8a682",
  "status": "fundo_individual",
  "source": "a_cinematic_highly_detailed_fantasy_arena_backgro.png"
 },
 {
  "id": "arena3-ferrum",
  "kind": "arenaBg",
  "file": "arenas/ferrum.webp",
  "width": 1672,
  "height": 941,
  "sha256": "ebdd2e0ba7b663bdcfe23e9452c6f37225d0c80d886f1f6dc3c5afa69d89ad54",
  "status": "fundo_individual",
  "source": "a_detailed_cinematic_sci_fi_industrial_arena_backg.png"
 },
 {
  "id": "arena3-coroa-partida",
  "kind": "arenaBg",
  "file": "arenas/coroa-partida.webp",
  "width": 1672,
  "height": 941,
  "sha256": "24336f3df6e24143af9b39b8060a6b0a58482e478be6e72f0b9549786ae66a4c",
  "status": "fundo_individual",
  "source": "a_dramatic_highly_detailed_digital_fantasy_enviro.png"
 },
 {
  "id": "arena3-veu",
  "kind": "arenaBg",
  "file": "arenas/veu.webp",
  "width": 1672,
  "height": 941,
  "sha256": "4e395e8eb341c071ae6eeb65f8539c9c6716b07e7dbdcbe38fde860d5def9bc0",
  "status": "fundo_individual",
  "source": "a_cinematic_highly_detailed_fantasy_gothic_cathed.png"
 },
 {
  "id": "arena3-vertice",
  "kind": "arenaBg",
  "file": "arenas/vertice.webp",
  "width": 1672,
  "height": 941,
  "sha256": "12d09ee53ad59ea836c3110cb34b0b5246f5d743a506c2d92894b26199876372",
  "status": "fundo_individual",
  "source": "a_cinematic_highly_detailed_ultra_detailed_fanta.png"
 },
 {
  "id": "arena3-instinto",
  "kind": "arenaBg",
  "file": "arenas/instinto.webp",
  "width": 1672,
  "height": 941,
  "sha256": "d125cc641ca3fcaf9ca44031d997fbfd40b580e6d63f7916893a68479312f4ed",
  "status": "fundo_individual",
  "source": "a_highly_detailed_fantasy_nature_ruins_arena_scene.png"
 },
 {
  "id": "recurso-creditos",
  "kind": "resource",
  "file": "recursos/creditos.webp",
  "width": 362,
  "height": 543,
  "sha256": "7d3df0b108bf9b1174da29d4206a526b6290a14e8e27b9c430755782bd9d16cb",
  "status": "recorte_provisorio_fundo_opaco",
  "source": "08-recursos"
 },
 {
  "id": "recurso-moeda-premium",
  "kind": "resource",
  "file": "recursos/moeda-premium.webp",
  "width": 362,
  "height": 543,
  "sha256": "2491ae12923630b4d8d23d71f3df135014ce564e1e84ac8af584a635160647f2",
  "status": "recorte_provisorio_fundo_opaco",
  "source": "08-recursos"
 },
 {
  "id": "recurso-essencia-cosmetica",
  "kind": "resource",
  "file": "recursos/essencia-cosmetica.webp",
  "width": 362,
  "height": 543,
  "sha256": "a601e4c768822915365b0b319509eb84dc03e2f5a837f373c4f980f25a97147c",
  "status": "recorte_provisorio_fundo_opaco",
  "source": "08-recursos"
 },
 {
  "id": "recurso-fragmento-personagem",
  "kind": "resource",
  "file": "recursos/fragmento-personagem.webp",
  "width": 362,
  "height": 543,
  "sha256": "adcc5f82eaade0917d84b723ec8b60cb0dd81bd7bca203a25ec4c9051f2a141e",
  "status": "recorte_provisorio_fundo_opaco",
  "source": "08-recursos"
 },
 {
  "id": "recurso-fragmento-skin",
  "kind": "resource",
  "file": "recursos/fragmento-skin.webp",
  "width": 362,
  "height": 543,
  "sha256": "60b98f8347f2ce043c5f735a2e7a0b9de0da3f89a8a072382dd2370e14efe608",
  "status": "recorte_provisorio_fundo_opaco",
  "source": "08-recursos"
 },
 {
  "id": "recurso-energia",
  "kind": "resource",
  "file": "recursos/energia.webp",
  "width": 362,
  "height": 543,
  "sha256": "33f210323318ba98201ff0eee0a5c3062ab6a8ebd9f73bca960e4cd488d803a6",
  "status": "recorte_provisorio_fundo_opaco",
  "source": "08-recursos"
 },
 {
  "id": "recurso-vida",
  "kind": "resource",
  "file": "recursos/vida.webp",
  "width": 362,
  "height": 543,
  "sha256": "5c6ae68f9243860693cf347ebacdf8e060d7bbaf2e5e737d8f3fb22679617449",
  "status": "recorte_provisorio_fundo_opaco",
  "source": "08-recursos"
 },
 {
  "id": "recurso-fragmento-relicario",
  "kind": "resource",
  "file": "recursos/fragmento-relicario.webp",
  "width": 362,
  "height": 543,
  "sha256": "7213b2bd2a2d4c1fdbc7b4f3ea4c8d5baa0a98180c5f16256722c98199fac021",
  "status": "recorte_provisorio_fundo_opaco",
  "source": "08-recursos"
 },
 {
  "id": "arena3-desvio-provisorio",
  "kind": "arenaBg",
  "file": "arenas/desvio-provisorio.webp",
  "width": 828,
  "height": 183,
  "sha256": "493ec8b625f6ac58d0e32518e3c1d35e19386e6e3737b1bdc8b473b4f4086050",
  "status": "recorte_provisorio",
  "source": "04-arenas"
 }
];
/** Referências de direção de arte (mockups) — somente documentação em docs/art/referencias/v3, NÃO servidas. */
export const V3_REFERENCES = [{"file":"01-menu-miticos.webp","tipo":"referencia_nao_usar_como_interface","width":1672,"height":941,"sha256":"b0cbdea5e6c0984b8cfab69ab1f28e7a6c00ac2e571a103f4ab216a2e8598073"},{"file":"02-cartas.webp","tipo":"referencia_nao_usar_como_interface","width":1672,"height":941,"sha256":"3d11304e71d7b3aacd24c53e969373b2f8df57bd834057473be2a097002e4ae2"},{"file":"03-combate-neo-arena.webp","tipo":"referencia_nao_usar_como_interface","width":1672,"height":941,"sha256":"52da5f25395872a9ab3ff06e3fb8739bf7a44ad493fc6cc051255a02ea08ed7f"},{"file":"04-arenas.webp","tipo":"referencia_nao_usar_como_interface","width":1672,"height":941,"sha256":"ddbd6673606ce0de19af763c48cafb2051fe3ad317e11a645794fb6356bc431e"},{"file":"05-mapa.webp","tipo":"referencia_nao_usar_como_interface","width":1671,"height":941,"sha256":"d51412a02aa7c5053c94d348c2775f1575d29771ee755a4f60ce24a9d7375ad6"},{"file":"06-relicarios-fechados.webp","tipo":"referencia_nao_usar_como_interface","width":1774,"height":887,"sha256":"1612f52bc84dfce576a1a09ba514a29f08ac3173be14cb4395bbdf5540ced2be"},{"file":"07-camara-relicarios.webp","tipo":"referencia_nao_usar_como_interface","width":1672,"height":941,"sha256":"f0ef018710a57de2c76479f3ceece8b2c4e3258c06a48b1fbefcf9b42be1ab4e"},{"file":"08-recursos.webp","tipo":"referencia_nao_usar_como_interface","width":1448,"height":1086,"sha256":"caade480bd792de2945365d22ce7d0b9b4c31f8ae8c5893a12d57d12605c5546"},{"file":"09-inventario.webp","tipo":"referencia_nao_usar_como_interface","width":1672,"height":941,"sha256":"ab826325be12c0b750f87af4db8aeac75c4ae3649f040af1b6883e4e8989b734"},{"file":"10-colecao.webp","tipo":"referencia_nao_usar_como_interface","width":1672,"height":941,"sha256":"1ee7ecf59a947568deca01a5c7004aba1bfb57d5429015b22482c8e35f38541d"},{"file":"11-decks.webp","tipo":"referencia_nao_usar_como_interface","width":1672,"height":941,"sha256":"5d159e0b0456ac82bdb061835d378b5374c51d736bbedbde4981198af4298150"},{"file":"12-mercado-oficina-perfil-clas-passe.webp","tipo":"referencia_nao_usar_como_interface","width":1491,"height":1055,"sha256":"80cc44c5ff7e03d3e6cb9ebf005924db83b0c0f23cbf924ecb573d8ad070c8c9"},{"file":"13-claude-estado-anterior.webp","tipo":"referencia_nao_usar_como_interface","width":909,"height":579,"sha256":"e4835341fd8f6dd4b2df12a22ec4ced346ba83828eb18660342be87bdd3cb5ed"},{"file":"detalhes/mercado.webp","tipo":"referencia_recortada","width":730,"height":390,"sha256":"87544a284484f02cd3bd2dc4a3a7325b4ea0dbce01482cc8f80736d667d950bc"},{"file":"detalhes/oficina.webp","tipo":"referencia_recortada","width":761,"height":390,"sha256":"31245956367af25f7e345b1d7a0643f17bdd0012bdd25684bd700e8b0701010e"},{"file":"detalhes/perfil.webp","tipo":"referencia_recortada","width":492,"height":380,"sha256":"9c847a6c58a4d19bd77330ea98e5c556bd748a71229829e8032e1b8b0e0df817"},{"file":"detalhes/clas.webp","tipo":"referencia_recortada","width":506,"height":380,"sha256":"29f2a5e5332c6c298d79d8827434fb0ab11db12e57be2db6ab56dcf34e66503e"},{"file":"detalhes/passe.webp","tipo":"referencia_recortada","width":493,"height":380,"sha256":"5e16d93cb04ecf02b07d73431af933327e70ef1f5fc7ceff4ab103b209d1df6f"}];

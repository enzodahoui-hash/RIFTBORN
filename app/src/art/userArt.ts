/**
 * Full Art supplied directly by the user in chat (outside the RIFTBORN kits), one entry per character.
 * Rules: file lives in public/art/riftborn/<origin>/<id>.webp (+ -480/-960, never upscaled);
 * the untouched original is kept in docs/art/fontes-usuario/; sha256 is of the served crop.
 * Origin must match the official ruleset (checked in rasterArt.ts) or the entry is ignored.
 */
export interface UserArt { id: string; origin: string; file: string; width: number; height: number; sha256: string; originalSha256: string; date: string; aiAssisted: boolean; notes: string }

export const USER_ART: UserArt[] = [
  { id: 'tostex', origin: 'ferrum', file: 'ferrum/tostex.webp', width: 959, height: 1199,
    sha256: 'd70e79a7e1c0498ff5bcf057a9eaae9eb25c1ecb7ec34cfab1d367f9edb2e386', originalSha256: '7e6dee1fa18be0fe8e08799e78fe2293a83b5a313e9f40bc2baafbcf793dea2f',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief do lote 1; original 1312x1199, recorte central 4:5 sem ampliação.' },
  { id: 'bateria', origin: 'ferrum', file: 'ferrum/bateria.webp', width: 440, height: 621,
    sha256: 'a7284ca97772cdb85e23237358fb080da684fe9d3c3cd79b4378dee6e5e36713', originalSha256: 'a7284ca97772cdb85e23237358fb080da684fe9d3c3cd79b4378dee6e5e36713',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem (brief do lote 1); arquivo original sem alteração, 440x621 (baixa resolução: pedir versão maior). Fundo com castelo, não industrial.' },
  { id: 'n-404', origin: 'ferrum', file: 'ferrum/n-404.webp', width: 1122, height: 1402,
    sha256: '3d89efd7914a765975469191a2d2f3bf5e370447224a723d0ffac74169b94169', originalSha256: '3d89efd7914a765975469191a2d2f3bf5e370447224a723d0ffac74169b94169',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem (brief do lote com bloco de carta); arquivo original sem alteração, 1122x1402.' },
  { id: 'gaspard-carrasco', origin: 'coroa-partida', file: 'coroa-partida/gaspard-carrasco.webp', width: 1122, height: 1402,
    sha256: 'e05dbdc2d24725b2ba68dc6fbb0ee440a6540f98462dbc53808d32986f2364ba', originalSha256: '0ea11d48fd6a74dee666234d0a9ed7c5786c613390996af87265acaa5c5db984',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief; original 1122x1402, sem ampliação. ' },
  { id: 'aurel', origin: 'coroa-partida', file: 'coroa-partida/aurel.webp', width: 1122, height: 1402,
    sha256: '6eaee9db6d57573505fa192761340c467c46a2c92195572b0094520a7f39573e', originalSha256: 'f194e9d9e66f997a6d11b517a3d5103d80d298033984880aff02678fc6c1a169',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief; original 1122x1402, sem ampliação. Sem a coroa quebrada flutuante nem o trono do brief.' },
  { id: 'lotus-carmesim', origin: 'coroa-partida', file: 'coroa-partida/lotus-carmesim.webp', width: 1122, height: 1402,
    sha256: '65c48409c8a72b93cfd12b03a5e42447415ffc87488b01200bda1db6739daede', originalSha256: 'bd0aed474d70d9c11b59da949e5fabc07b035e2632758891a33a2a57a2904a68',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief; original 1122x1402, sem ampliação. Enviada com o nome Seraphina; atribuída à Lótus Carmesim por decisão do usuário (confere com o brief dela).' },
  { id: 'seraphina-de-ferro', origin: 'coroa-partida', file: 'coroa-partida/seraphina-de-ferro.webp', width: 1122, height: 1402,
    sha256: 'dfdba70dee18eadd18e65b209fc157da3cedccb67dd1ea6507bde823123f4f84', originalSha256: '2e2707fbcd4a950b00e3ca3fccbef9a093d98c6adb7bea94914f6a04e1865d93',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief; original 1122x1402, sem ampliação. ' },
  { id: 'sir-pato', origin: 'coroa-partida', file: 'coroa-partida/sir-pato.webp', width: 1122, height: 1402,
    sha256: '10d6b1e42d2f874d61592c25e11974e6fc8558994eab4bba1827e41022bfc097', originalSha256: '81237b942597487b15128056bb3169623ddab019f152090881ecf544e261f178',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief; original 1122x1402, sem ampliação. ' },
  { id: 'valeria-da-ponte', origin: 'coroa-partida', file: 'coroa-partida/valeria-da-ponte.webp', width: 1122, height: 1402,
    sha256: '39f111e66560998161a9e7cc61a8b602468965df04fea6c8fd467302bb1b4632', originalSha256: 'a55f2782b04639e6d28378edb9ffad699d2bfff47aa1264b98b68a5005512a4e',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief; original 1122x1402, sem ampliação. Versão 2 (cabelo loiro, para diferenciar de Seraphina e Lótus); v1 guardada como valeria-da-ponte-original-v1.webp.' },
  { id: 'bardo-mudo', origin: 'coroa-partida', file: 'coroa-partida/bardo-mudo.webp', width: 1122, height: 1402,
    sha256: '7ca3d3bad6aaa1ec0868e2b1bb2836d87a064adcc359875b97a0295d9f21ed41', originalSha256: '95395a56edde7613b37bf6ef275bd73c91b4929a35cc245532621f04dd09dc0a',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief; original 1122x1402, sem ampliação. ' },
  { id: 'escudeiro-bento', origin: 'coroa-partida', file: 'coroa-partida/escudeiro-bento.webp', width: 1122, height: 1402,
    sha256: 'd47e9852dbc7858947468f3516b0111bafabe866a1d00fb9ae0d0487dd31cc1b', originalSha256: 'e5e2af8cb72802775a0dd1fac453e457a14aa3fe594b47eb7f780d040da0224f',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief; original 1122x1402, sem ampliação. ' },
];

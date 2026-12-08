/** Writes clearly-labelled placeholder SVGs for every catalog entry in 'placeholder' state. `node scripts/gen-placeholders.ts` */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { ASSETS, ASSET_DIRS } from '../src/assets/manifest.ts';

const root = new URL('../public/', import.meta.url);
const esc = (s: string) => s.replace(/[<&>]/g, (c) => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' }[c]!));
function svg(id: string, w: number, h: number, title: string, sub: string) {
  const W = Math.min(w, 1600), H = Math.round((h / w) * W);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs><pattern id="s" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="40" height="40" fill="#14111c"/><rect width="20" height="40" fill="#1c1826"/></pattern></defs>
<rect width="100%" height="100%" fill="url(#s)"/><rect x="8" y="8" width="${W - 16}" height="${H - 16}" fill="none" stroke="#e0b04a" stroke-width="4" stroke-dasharray="18 10"/>
<text x="50%" y="46%" fill="#e0b04a" font-family="sans-serif" font-size="${Math.round(W / 14)}" font-weight="700" text-anchor="middle">${esc(title)}</text>
<text x="50%" y="56%" fill="#cfc6e0" font-family="monospace" font-size="${Math.round(W / 34)}" text-anchor="middle">${esc(id)}</text>
<text x="50%" y="63%" fill="#8a829c" font-family="sans-serif" font-size="${Math.round(W / 40)}" text-anchor="middle">${esc(sub)}</text></svg>\n`;
}
let n = 0;
for (const dir of new Set(Object.values(ASSET_DIRS))) {
  mkdirSync(new URL(`assets/${dir}/`, root), { recursive: true });
  writeFileSync(new URL(`assets/${dir}/_placeholder.svg`, root), svg(dir, 1024, 1024, 'PLACEHOLDER', 'substituir via catálogo de assets'));
}
writeFileSync(new URL('assets/characters/_pending.svg', root), svg('arte aprovada', 1000, 1400, 'ARTE APROVADA', 'arquivo pendente de envio — não substituir por arte gerada'));
for (const a of ASSETS) {
  if (!a.file || a.approval !== 'placeholder' || a.type === 'audio' || a.type === 'video') continue;
  const url = new URL(a.file, root);
  if (existsSync(url)) continue; // never overwrite (could be a delivered file)
  writeFileSync(url, svg(a.id, a.width, a.height, 'PLACEHOLDER', `${a.width}×${a.height} · ${a.ratio} · camadas: ${a.layers.join(', ') || '—'}`)); n++;
}
writeFileSync(new URL('assets/README.md', root), `# Assets\n\nArte é resolvida SOMENTE via \`src/assets/manifest.ts\`. Para substituir um placeholder: coloque o arquivo final no caminho do campo \`file\`, atualize \`approval: 'aprovado'\`, \`version\`, dimensões e camadas. Nenhuma tela precisa mudar.\n\nTodos os SVG listrados com "PLACEHOLDER" são provisórios e não representam a arte final.\n`);
console.log('placeholders written:', n);

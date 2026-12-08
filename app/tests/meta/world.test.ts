import { test } from 'node:test';
import assert from 'node:assert/strict';
import { regionProgress, worldProgress, REGION_LAYOUT } from '../../src/meta/world.ts';

const cast = [
  { id: 'zed', origin: 'ordem-do-eclipse', status: 'oficial' }, { id: 'taro', origin: 'ordem-do-eclipse', status: 'oficial' },
  { id: 'don-capone', origin: 'sindicato', status: 'legado' },
];
test('progresso por região vem das unidades reais e ignora legado, destruídas e de outros jogadores', () => {
  const units = [
    { characterId: 'zed', owner: 'me' }, { characterId: 'zed', owner: 'me' }, { characterId: 'taro', owner: 'me', destroyed: true },
    { characterId: 'taro', owner: 'npc' }, { characterId: 'don-capone', owner: 'me' },
  ];
  const r = regionProgress(cast, units, 'me');
  assert.equal(r.length, 7);
  const ecl = r.find((x) => x.origin === 'ordem-do-eclipse')!;
  assert.deepEqual([ecl.castSize, ecl.discovered, ecl.units, ecl.pct], [2, 1, 2, 50]);
  const v = r.find((x) => x.origin === 'vertice')!;
  assert.equal(v.castPending, true); assert.equal(v.pct, null);
  assert.deepEqual(worldProgress(r), { discovered: 1, total: 2, pct: 50 });
});
test('Ilha das Sombras é a única ilha separada e há 7 regiões', () => {
  assert.equal(Object.keys(REGION_LAYOUT).length, 7);
  assert.deepEqual(Object.entries(REGION_LAYOUT).filter(([, l]) => l.island).map(([k]) => k), ['ordem-do-eclipse']);
});

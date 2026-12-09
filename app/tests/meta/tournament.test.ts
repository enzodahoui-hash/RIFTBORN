import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../src/meta/tournament.ts';

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `P${i + 1}`, deck: [], mmr: 1000 }));
function full(n: 8 | 16) {
  const t = T.emptyTourn('t1', n, 0);
  for (const p of players(n)) assert.equal(T.join(t, p), null);
  T.start(t, players(n).map((p) => p.id), 0);
  return t;
}
let mid = 0;
function game(t: T.TournDoc, s: T.Series, winner: string | null, now = 0) {
  const id = `m${++mid}`; s.current = id; T.recordGame(t, id, winner, now);
}

test('torneio: inscrições, cheio, saída só antes de começar', () => {
  const t = T.emptyTourn('t', 8, 0);
  for (const p of players(8)) T.join(t, p);
  assert.equal(T.join(t, { id: 'x', name: 'x', deck: [], mmr: 0 }), 'FULL');
  assert.equal(T.join(t, players(1)[0]), 'ALREADY_IN');
  assert.equal(T.leave(t, 'p8'), null);
  T.join(t, players(8)[7]);
  T.start(t, players(8).map((p) => p.id), 0);
  assert.equal(T.leave(t, 'p1'), 'NOT_OPEN');
  assert.equal(Object.keys(t.series).length, 4, '4 confrontos na 1ª rodada (1×8, 4×5, 2×7, 3×6)');
  assert.deepEqual([t.series['0-0'].a, t.series['0-0'].b], ['p1', 'p8']);
});

test('torneio: melhor de 3, empates não contam, decisão por semente após 5 jogos, colocações', () => {
  const t = full(8);
  const s = t.series['0-0'];
  game(t, s, 'p8'); game(t, s, null); game(t, s, 'p1');
  assert.equal(s.done, undefined);
  game(t, s, 'p1');
  assert.equal(s.done?.winner, 'p1');
  const s2 = t.series['0-1'];
  for (let i = 0; i < 5; i++) game(t, s2, null);
  assert.equal(s2.done?.winner, t.series['0-1'].a, 'empate após 5 jogos: semente melhor avança');
  // fecha o resto do chaveamento sempre com o jogador "a"
  while (t.status === 'running') { const open = Object.values(t.series).find((x) => !x.done)!; game(t, open, open.a); game(t, open, open.a); }
  assert.equal(t.placements!.filter((p) => p.place === 1).length, 1);
  assert.equal(t.placements!.filter((p) => p.place === 2).length, 1);
  assert.equal(t.placements!.filter((p) => p.place === 3).length, 2);
  assert.equal(T.recordGame(t, 'm-nao-existe', 'p1', 0), null);
});

test('torneio: W.O. — só quem fez check-in vence; ninguém → semente melhor, sem jogos jogados', () => {
  const t = full(8);
  T.checkIn(t, 'p8');
  assert.deepEqual(T.walkovers(t, T.TOURN.walkoverMs - 1), [], 'antes do prazo nada acontece');
  const d = T.walkovers(t, T.TOURN.walkoverMs);
  const s = t.series['0-0'];
  assert.equal(s.done?.winner, 'p8'); assert.equal(s.done?.wo, 'checkin');
  assert.equal(t.series['0-1'].done?.wo, 'noshow');
  assert.equal(t.series['0-1'].done?.winner, t.series['0-1'].a);
  assert.ok(d.length >= 4);
  assert.equal(T.playedGames(t, 'p8'), 0);
  // os dois com check-in: nunca W.O. (o servidor inicia a partida)
  const s3 = Object.values(t.series).find((x) => !x.done)!;
  T.checkIn(t, s3.a); T.checkIn(t, s3.b);
  T.walkovers(t, 10 * T.TOURN.walkoverMs);
  assert.equal(s3.done, undefined);
});

test('torneio: visão pública não expõe decks nem MMR', () => {
  const t = full(8);
  t.players[0].deck = ['u_segredo']; t.players[0].mmr = 1777;
  const v = JSON.stringify(T.publicView(t, 'p2'));
  assert.ok(!v.includes('u_segredo') && !v.includes('1777'));
  assert.equal(T.publicView(t, 'p1').mySeries?.opponent, 'P8');
});

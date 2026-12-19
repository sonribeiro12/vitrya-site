import test from 'node:test'; import assert from 'node:assert/strict';
import { BLOCOS, FACES, face, horarios, nascePoe, sol, modulo } from '../public/assets/js/cond4-dados.js';
test('são 448 apartamentos em 14 blocos: 64 nascente, 64 poente, 160 norte, 160 sul', () => {
  const c = {}; for (const b of BLOCOS) for (let f = 1; f <= 8; f++) c[face(b.n, f)] = (c[face(b.n, f)] || 0) + 4;
  assert.deepEqual(c, { norte: 160, sul: 160, poente: 64, nascente: 64 });
});
test('faces conferidas na implantação', () => {
  assert.equal(face(6, 5), 'nascente'); assert.equal(face(6, 1), 'poente'); assert.equal(face(9, 1), 'nascente'); assert.equal(face(10, 8), 'poente');
  assert.equal(face(11, 8), 'nascente'); assert.equal(face(1, 1), 'norte'); assert.equal(face(2, 1), 'sul'); assert.equal(face(13, 4), 'norte'); assert.equal(face(14, 5), 'norte');
});
test('nascente só tem sol até o começo da tarde e poente só depois', () => {
  for (const [m, d] of [[11, 21], [2, 20], [5, 21]]) { const t = new Date(2026, m, d);
    assert.ok(horarios(t, FACES.nascente.az).at(-1)[1] <= 12.6 * 60); assert.ok(horarios(t, FACES.poente.az)[0][0] >= 11.4 * 60); }
});
test('sol nasce a leste, se põe a oeste e o verão tem dia mais longo', () => {
  const v = new Date(2026, 11, 21), i = new Date(2026, 5, 21); assert.ok(sol(v, 7).az < 180 && sol(v, 17).az > 180);
  const dur = (t) => { const [a, b] = nascePoe(t); return b - a; }; assert.ok(dur(v) > dur(i) + 60);
});
test('módulos da Ilha', () => { assert.equal(BLOCOS.filter((b) => modulo(b.n) === 1).length, 7); assert.equal(modulo(9), 1); assert.equal(modulo(7), 2); });

import { readFileSync } from 'node:fs'; import { conferir } from '../scripts/situacao-cond4.mjs';
const mapa = (troca = {}) => Array.from({ length: 14 }, (_, i) => troca[i + 1] ?? `${i + 1}|32|32,0,0|`).join('\n');
test('leitura do mapa: aceita a correta e recusa a incompleta ou que não fecha', () => {
  assert.deepEqual(conferir(mapa({ 2: '2|32|30,2,0|208,305' })), { 2: ['208', '305'] });
  assert.deepEqual(conferir(mapa({ 4: '4|32|31,1,0|4' })), { 4: ['408'] });
  for (const ruim of [{ 2: '2|31|32,0,0|' }, { 2: '2|32|30,2,0|208' }, { 2: '2|32|31,1,0|999' }, { 2: '1|32|32,0,0|' }]) assert.throws(() => conferir(mapa(ruim)));
  assert.throws(() => conferir('1|32|32,0,0|'));
});
test('situação publicada só tem unidades que existem', () => {
  const j = JSON.parse(readFileSync(new URL('../public/assets/cond4-situacao.json', import.meta.url), 'utf8')); assert.ok(!Number.isNaN(Date.parse(j.atualizado)));
  for (const [b, us] of Object.entries(j.indisponiveis)) { assert.ok(BLOCOS.some((x) => x.n === +b)); for (const u of us) assert.match(u, /^[1-4]0[1-8]$/); }
});

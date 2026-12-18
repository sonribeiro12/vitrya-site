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

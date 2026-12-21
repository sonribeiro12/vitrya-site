import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCOS, FACES, face, ponta, horarios } from '../public/assets/js/pp-dados.js';
import { readFileSync } from 'node:fs';

test('Parque Primavera: 28 blocos, metade manhã e metade tarde', () => {
  assert.equal(BLOCOS.length, 28);
  const c = { manha: 0, tarde: 0 };
  for (const b of BLOCOS) for (let f = 1; f <= 4; f++) c[face(b.n, f)] += 4;
  assert.deepEqual(c, { manha: 224, tarde: 224 });
  assert.equal(FACES.tarde.az, 315); assert.equal(FACES.manha.az, 135);
});

test('Parque Primavera: lado de cada final conforme a implantação do book', () => {
  // bloco da esquerda (e os sozinhos 1 e 12): 02 e 03 em cima (noroeste), 01 e 04 embaixo
  for (const n of [1, 2, 12, 13, 27]) { assert.equal(face(n, 2), 'tarde'); assert.equal(face(n, 3), 'tarde'); assert.equal(face(n, 1), 'manha'); assert.equal(face(n, 4), 'manha'); }
  // bloco da direita, espelhado: 04 e 01 em cima, 03 e 02 embaixo
  for (const n of [3, 7, 14, 28]) { assert.equal(face(n, 4), 'tarde'); assert.equal(face(n, 1), 'tarde'); assert.equal(face(n, 3), 'manha'); assert.equal(face(n, 2), 'manha'); }
  assert.equal(ponta(13, 1), true); assert.equal(ponta(13, 4), false); assert.equal(ponta(12, 4), true);
});

test('Parque Primavera: sol da manhã acaba antes do meio-dia no inverno', () => {
  const [[, fim]] = horarios(new Date(2026, 5, 21), FACES.manha.az);
  assert.ok(fim < 12 * 60);
  const [[ini]] = horarios(new Date(2026, 11, 21), FACES.tarde.az);
  assert.ok(ini >= 12 * 60);
});

test('Parque Primavera: espelho com 448 unidades possíveis e só finais 01 a 04', () => {
  const j = JSON.parse(readFileSync(new URL('../public/assets/pp-situacao.json', import.meta.url)));
  for (const [b, l] of Object.entries(j.disponiveis)) { assert.ok(+b >= 1 && +b <= 28); for (const u of l) assert.match(u, /^[1-4]0[1-4]$/); }
});

test('Parque Primavera: conferência da leitura do espelho', async () => {
  const { conferir } = await import('../scripts/situacao-pp.mjs');
  const linhas = Array.from({ length: 28 }, (_, i) => `${i + 1}|16|${i === 0 ? 'DDRDDDDDDDDDIDRI' : 'RRRRRRRRRRRRRRRR'}`).join('\n');
  assert.deepEqual(conferir(linhas)['1'], ['102', '201', '202', '203', '204', '301', '302', '303', '304', '401', '402', '404'].sort((a, b) => a - b));
  assert.throws(() => conferir(linhas.replace('2|16|', '2|15|')));
  assert.throws(() => conferir(linhas.replace('28|16|RRRRRRRRRRRRRRRR', '28|16|RRRRRRRRRRRRRRR?')));
  assert.throws(() => conferir(linhas.split('\n').slice(0, 27).join('\n')));
});

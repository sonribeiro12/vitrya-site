// Recebe a leitura do mapa (scripts/ler-mapa-cond4.js) pela entrada padrão, confere e grava o JSON do site.
// Uso: node scripts/situacao-cond4.mjs < leitura.txt
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const ARQ = new URL('../public/assets/cond4-situacao.json', import.meta.url);

export function conferir(texto) {
  const ind = {}, vistos = new Set();
  for (const linha of texto.trim().split(/\r?\n/)) {
    const [n, q, tot, lista = ''] = linha.trim().split('|'), b = Number(n);
    if (!(b >= 1 && b <= 14) || vistos.has(b)) throw new Error(`Bloco inválido ou repetido: ${linha}`);
    vistos.add(b);
    if (q !== '32') throw new Error(`Bloco ${b}: li ${q} unidades, esperava 32`);
    const t = (tot || '').split(',').map(Number), us = lista.split(',').filter(Boolean).map((u) => (b === 4 && u === '4' ? '408' : u)); // no mapa da Ilha o 408 do bloco 4 está cadastrado como "4"
    if (t.length !== 3 || t.some(Number.isNaN) || t[0] + t[1] + t[2] !== 32) throw new Error(`Bloco ${b}: totais do mapa não fecham 32 (${tot})`);
    if (us.some((u) => !/^[1-4]0[1-8]$/.test(u)) || new Set(us).size !== us.length) throw new Error(`Bloco ${b}: unidade estranha em "${lista}"`);
    if (us.length !== t[1] + t[2]) throw new Error(`Bloco ${b}: ${us.length} coloridas, mas o mapa diz ${t[1] + t[2]}`);
    if (us.length) ind[b] = us.sort();
  }
  if (vistos.size !== 14) throw new Error(`Li ${vistos.size} blocos, esperava 14`);
  return ind;
}
const plano = (o) => Object.entries(o || {}).flatMap(([b, us]) => us.map((u) => `bloco ${b} apto ${u}`));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ind = conferir(readFileSync(0, 'utf8')), antes = existsSync(ARQ) ? plano(JSON.parse(readFileSync(ARQ, 'utf8')).indisponiveis) : [], agora = plano(ind);
  const novas = agora.filter((u) => !antes.includes(u)), livres = antes.filter((u) => !agora.includes(u));
  if (antes.length && novas.length + livres.length > 60 && !process.argv.includes('--forcar')) throw new Error(`Mudaram ${novas.length + livres.length} unidades de uma vez. Confira o mapa antes de publicar.`);
  writeFileSync(ARQ, JSON.stringify({ atualizado: new Date().toISOString(), indisponiveis: ind }) + '\n');
  console.log(`Indisponíveis: ${agora.length}. Disponíveis: ${448 - agora.length}.`);
  console.log(`Novas indisponíveis: ${novas.join('; ') || 'nenhuma'}`); console.log(`Voltaram a ficar disponíveis: ${livres.join('; ') || 'nenhuma'}`);
}

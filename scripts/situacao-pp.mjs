// Recebe a leitura do espelho do Dommus (scripts/ler-espelho-pp.js) pela entrada padrão, confere e grava o JSON do site.
// Uso: node scripts/situacao-pp.mjs < leitura.txt
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const ARQ = new URL('../public/assets/pp-situacao.json', import.meta.url);
const ORDEM = [4, 3, 2, 1].flatMap((a) => [1, 2, 3, 4].map((f) => String(a * 100 + f)));

export function conferir(texto) {
  const disp = {}, vistos = new Set();
  for (const linha of texto.trim().split(/\r?\n/)) {
    const [n, q, st = ''] = linha.trim().split('|'), b = Number(n);
    if (!(b >= 1 && b <= 28) || vistos.has(b)) throw new Error(`Bloco inválido ou repetido: ${linha}`);
    vistos.add(b);
    if (q !== '16') throw new Error(`Bloco ${b}: li ${q} unidades, esperava 16`);
    if (!/^[DRIAXVC]{16}$/.test(st)) throw new Error(`Bloco ${b}: situação desconhecida em "${st}"`);
    const l = ORDEM.filter((u, i) => st[i] === 'D'); if (l.length) disp[b] = l.sort((x, y) => x - y);
  }
  if (vistos.size !== 28) throw new Error(`Li ${vistos.size} blocos, esperava 28`);
  return disp;
}
const plano = (o) => Object.entries(o || {}).flatMap(([b, us]) => us.map((u) => `bloco ${b} apto ${u}`));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const disp = conferir(readFileSync(0, 'utf8')), antes = existsSync(ARQ) ? plano(JSON.parse(readFileSync(ARQ, 'utf8')).disponiveis) : [], agora = plano(disp);
  const novas = agora.filter((u) => !antes.includes(u)), sairam = antes.filter((u) => !agora.includes(u));
  if (antes.length && novas.length + sairam.length > 40 && !process.argv.includes('--forcar')) throw new Error(`Mudaram ${novas.length + sairam.length} unidades de uma vez. Confira o espelho antes de publicar.`);
  writeFileSync(ARQ, JSON.stringify({ atualizado: new Date().toISOString(), fonte: 'Espelho de vendas Dommus da ViaSul', disponiveis: disp }) + '\n');
  console.log(`Disponíveis: ${agora.length}. Indisponíveis: ${448 - agora.length}.`);
  console.log(`Deixaram de estar disponíveis: ${sairam.join('; ') || 'nenhuma'}`); console.log(`Ficaram disponíveis: ${novas.join('; ') || 'nenhuma'}`);
}

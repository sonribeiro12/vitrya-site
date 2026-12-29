// Condomínio 4 do Águas do Cerrado: posição dos blocos, número dos apartamentos e conta do sol.
// Fonte: implantação oficial da Ilha (PDF). Norte conferido no satélite: o eixo dos prédios
// tem 15° de giro, alinhado à Av. Enio Rospierski.
export const LAT = -13.1, LON = -55.91, FUSO = -4, GIRO = 15;
const D = Math.PI / 180;

// c = centro em metros na planta; frente = lado da entrada na planta (cima, baixo, esq, dir).
export const BLOCOS = [
  { n: 1, c: [110.7, 90.7], frente: 'cima' }, { n: 2, c: [110.3, 27.8], frente: 'baixo' },
  { n: 3, c: [110.8, -3.3], frente: 'cima' }, { n: 4, c: [110.3, -66.2], frente: 'baixo' },
  { n: 5, c: [110.8, -110.2], frente: 'baixo' }, { n: 6, c: [54.2, 46.5], frente: 'esq' },
  { n: 7, c: [39.5, -7.9], frente: 'cima' }, { n: 8, c: [39.0, -70.8], frente: 'baixo' },
  { n: 9, c: [-8.7, 45.8], frente: 'dir' }, { n: 10, c: [-23.8, -25.4], frente: 'dir' },
  { n: 11, c: [-39.7, 46.5], frente: 'esq' }, { n: 12, c: [-115.6, -6.8], frente: 'baixo' },
  { n: 13, c: [-115.1, 56.2], frente: 'cima' }, { n: 14, c: [-115.6, 88.2], frente: 'baixo' },
];
export const MODULO1 = [1, 2, 3, 4, 5, 6, 9];
export const modulo = (n) => (MODULO1.includes(n) ? 1 : 2);

// Para onde olha cada lado da planta, em graus a partir do norte.
const LADO = { cima: 'norte', dir: 'nascente', baixo: 'sul', esq: 'poente' };
const OPOSTO = { cima: 'baixo', baixo: 'cima', esq: 'dir', dir: 'esq' };
export const FACES = {
  nascente: { nome: 'Sol nascente', curto: 'Nascente', az: 90 - GIRO, cor: '#f4b82e', olha: 'leste' },
  poente: { nome: 'Sol poente', curto: 'Poente', az: 270 - GIRO, cor: '#e2552b', olha: 'oeste' },
  norte: { nome: 'Face norte', curto: 'Norte', az: 360 - GIRO, cor: '#4aa58c', olha: 'norte' },
  sul: { nome: 'Face sul', curto: 'Sul', az: 180 - GIRO, cor: '#4c86c6', olha: 'sul' },
};

// Finais 01 a 04 ficam no lado da entrada; 05 a 08, no lado oposto (igual nos 14 blocos).
export function face(bloco, final) {
  const b = BLOCOS.find((x) => x.n === bloco);
  return LADO[final <= 4 ? b.frente : OPOSTO[b.frente]];
}
export const apto = (andar, final) => andar * 100 + final;

// ── Sol ───────────────────────────────────────────────────────────────────
// Posição do sol na hora do relógio de Mato Grosso (h em horas decimais).
export function sol(data, h) {
  const N = Math.round((Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()) - Date.UTC(data.getFullYear(), 0, 0)) / 864e5);
  const B = (2 * Math.PI * (N - 81)) / 365;
  const eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const solar = h + (4 * (LON - FUSO * 15) + eq) / 60;
  const dec = 23.44 * D * Math.sin((2 * Math.PI * (284 + N)) / 365), H = (solar - 12) * 15 * D, la = LAT * D;
  const e = -Math.cos(dec) * Math.sin(H);
  const n = Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.cos(H) * Math.sin(la);
  const u = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H);
  return { alt: Math.asin(Math.max(-1, Math.min(1, u))) / D, az: ((Math.atan2(e, n) / D) + 360) % 360, e, n, u };
}
export const bateSol = (p, az) => p.alt > 0 && Math.cos((p.az - az) * D) > 0.02;

// Intervalos de sol direto na fachada, sem descontar a sombra de prédios e árvores.
export function horarios(data, az) {
  const lista = []; let ini = null;
  for (let m = 240; m <= 1260; m += 5) {
    const ok = bateSol(sol(data, m / 60), az);
    if (ok && ini === null) ini = m;
    if (!ok && ini !== null) { lista.push([ini, m]); ini = null; }
  }
  return lista.filter(([a, b]) => b - a >= 20);
}
export function nascePoe(data) {
  let a = null, b = null;
  for (let m = 240; m <= 1260; m++) { const s = sol(data, m / 60).alt > -0.83; if (s && a === null) a = m; if (s) b = m; }
  return [a, b];
}
export const hora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;

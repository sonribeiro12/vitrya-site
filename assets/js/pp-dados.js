// Parque Primavera (ViaSul): posição dos blocos, lado de cada apartamento e conta do sol.
// Fonte: implantação do book oficial da ViaSul (página 20). Norte conferido no satélite:
// o "para cima" da planta aponta para o noroeste, alinhado à Avenida Chile (rumo 315°).
export const LAT = -13.0925, LON = -55.9185, FUSO = -4, GIRO = 45;
const D = Math.PI / 180;

// Pontos da planta do book (874 x 1240) para metros. ESC conferido pela área total de 30.008 m².
export const ESC = 0.36, X0 = 430, Y0 = 340;
export const px = (x, y) => [(x - X0) * ESC, (y - Y0) * ESC];

// Pares de prédios colados [esquerdo, direito, x, y]; blocos 1 e 12 ficam sozinhos.
const PARES = [[2, 3, 409.6, 266.8], [4, 5, 509, 266.8], [6, 7, 279.8, 376], [8, 9, 378, 376], [10, 11, 477, 376],
  [13, 14, 280, 482], [15, 16, 378, 482], [17, 18, 477, 482], [19, 20, 577, 482],
  [21, 22, 280, 592], [23, 24, 378, 592], [25, 26, 477, 592], [27, 28, 577, 592]];
export const UW = 7.6, UD = 7.1, MEIO = 4.6; // largura e fundo do apartamento; faixa central (escada e hall)
export const BLOCOS = [{ n: 1, lado: 'so', c: px(329.6, 266.8) }, { n: 12, lado: 'so', c: px(556, 376) },
  ...PARES.flatMap(([a, b, x, y]) => { const [cx, cz] = px(x, y); return [{ n: a, lado: 'esq', c: [cx - UW, cz] }, { n: b, lado: 'dir', c: [cx + UW, cz] }]; })]
  .sort((x, y) => x.n - y.n);
export const fase = (n) => (n <= 11 ? 1 : n <= 20 ? 2 : 3);

// Na planta: bloco da esquerda (e os sozinhos) tem 02 e 03 em cima, 01 e 04 embaixo.
// Bloco da direita é espelhado: 04 e 01 em cima, 03 e 02 embaixo. Finais 01 e 02 ficam na ponta.
export const POS = { esq: { 2: [0, 0], 3: [1, 0], 1: [0, 1], 4: [1, 1] }, so: { 2: [0, 0], 3: [1, 0], 1: [0, 1], 4: [1, 1] }, dir: { 4: [0, 0], 1: [1, 0], 3: [0, 1], 2: [1, 1] } };
export const ladoDe = (n) => BLOCOS.find((b) => b.n === n).lado;
export const FACES = {
  manha: { nome: 'Sol da manhã', curto: 'Manhã', az: 180 - GIRO, cor: '#f4b82e', olha: 'sudeste' },
  tarde: { nome: 'Sol da tarde', curto: 'Tarde', az: 360 - GIRO, cor: '#e2552b', olha: 'noroeste' },
};
export function face(bloco, final) { return POS[ladoDe(bloco)][final][1] === 0 ? 'tarde' : 'manha'; }
export const ponta = (bloco, final) => ladoDe(bloco) === 'so' || final <= 2;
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

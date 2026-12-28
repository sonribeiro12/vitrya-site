// Vizinhos do Parque Primavera desenhados: Residencial Europa I, obra do Europa II e as casas da frente da rua.
// Posições e alturas medidas no voo de drone de 23/12/2026; tudo vira uma peça só para não pesar.
export function vizinhosPP(T, sc, d) {
  const p = [], c = [], nr = [], cor = new T.Color(), y0 = d.europa;
  const quad = (v, n, k) => { // confere o lado de fora antes de guardar
    const [a, b, e] = v, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
    const o = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    cor.set(k); for (const i of o) { p.push(...v[i]); nr.push(...n); c.push(cor.r, cor.g, cor.b); }
  };
  // quadro local: x ao longo do comprimento, z na largura, girado e apoiado no chão
  const local = (X, Z, graus, Y) => {
    const g = (graus * Math.PI) / 180, C = Math.cos(g), S = Math.sin(g), w = (x, y, z) => [X + x * C - z * S, Y + y, Z + x * S + z * C];
    const N = [[-S, 0, C], [S, 0, -C], [C, 0, S], [-C, 0, -S]];
    const face = (f, a, b, u, v, e, k) => quad([[a, u], [b, u], [b, v], [a, v]].map(([t, y]) => (f === 0 ? w(t, y, e) : f === 1 ? w(t, y, -e) : f === 2 ? w(e, y, t) : w(-e, y, t))), N[f], k);
    const chao = (a, b, m, n, y, k) => quad([w(a, y, m), w(b, y, m), w(b, y, n), w(a, y, n)], [0, 1, 0], k);
    const caixa = (a, b, m, n, u, v, k, t = k) => {
      quad([w(a, u, n), w(b, u, n), w(b, v, n), w(a, v, n)], N[0], k); quad([w(a, u, m), w(b, u, m), w(b, v, m), w(a, v, m)], N[1], k);
      quad([w(b, u, m), w(b, u, n), w(b, v, n), w(b, v, m)], N[2], k); quad([w(a, u, m), w(a, u, n), w(a, v, n), w(a, v, m)], N[3], k); chao(a, b, m, n, v, t);
    };
    return { face, chao, caixa };
  };
  const muro = (pts, h, k, Y = y0) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); local((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, Y).caixa(-l / 2, l / 2, -0.15, 0.15, -1.5, h, k); } };
  const BR = 0xeeebe3, CZ = 0x5b5c61, MR = 0x84564a, VD = 0x2b343d, LAJE = 0xc9c5bb;

  // ── Residencial Europa I: 5 andares, branco com faixas cinza e cantos marrons, casa de máquinas no alto
  const bloco = (X, Z, g) => {
    const L = local(X, Z, g, y0), H = 15.3, A = 2.85;
    L.caixa(-18, -2, -7.5, 7.5, -1, H, BR, LAJE); L.caixa(2, 18, -7.5, 7.5, -1, H, BR, LAJE); L.caixa(-2, 2, -5.6, 5.6, -1, H, CZ, LAJE);
    L.caixa(-8, 5, -4.2, 4.2, H - 0.2, H + 4.1, BR); L.caixa(-4, 1, -2.4, 2.4, H + 4, H + 5, 0xdedbd2);
    for (const f of [0, 1]) for (const s of [-1, 1]) {
      const z = (a, b, u, v, e, k) => L.face(f, Math.min(a * s, b * s), Math.max(a * s, b * s), u, v, e, k);
      z(15, 18, -1, H, 7.58, MR); z(13.9, 15, -1, H, 7.58, CZ); z(2, 3.8, -1, H, 7.58, CZ); z(3.8, 13.9, H - 1.2, H, 7.58, CZ);
      for (let k = 0; k < 5; k++) { const y = k * A + 1; for (const x of [5.4, 8.8, 12.2]) z(x - 0.8, x + 0.8, y, y + 1.25, 7.66, VD); z(15.9, 16.8, y + 0.3, y + 0.9, 7.8, 0xe4e4e2); }
    }
    for (const f of [0, 1]) for (let k = 0; k < 5; k++) L.face(f, -0.8, 0.8, k * A + 1, k * A + 2.25, 5.68, VD);
    for (const f of [2, 3]) {
      L.face(f, -7.5, -4.4, -1, H, 18.08, MR); L.face(f, 4.4, 7.5, -1, H, 18.08, MR); L.face(f, -4.4, -3.5, -1, H, 18.08, CZ); L.face(f, 3.5, 4.4, -1, H, 18.08, CZ); L.face(f, -3.5, 3.5, H - 1.2, H, 18.08, CZ);
      for (let k = 0; k < 5; k++) { const y = k * A + 1; for (const x of [-1.8, 1.8]) L.face(f, x - 1, x + 1, y, y + 1.25, 18.16, VD); }
    }
  };
  const U = 41.5; // eixo do condomínio
  // chão: gramado, ruas internas e estacionamento da frente
  const poli = (pts, y, k) => { for (let i = 1; i < pts.length - 1; i++) { const v = [pts[0], pts[i], pts[i + 1], pts[i + 1]].map(([a, b]) => [a, y0 + y, b]); quad(v, [0, 1, 0], k); } };
  poli([[-72, -247], [52, -141], [153, -231], [83, -290], [28, -349]], 0.1, 0x7d9f52);
  local(-19, -293, -45.5, y0).chao(-68, 70, -4, 13, 0.22, 0x9b9a98);
  { const L = local(39, -243, U, y0); L.chao(-62, 62, -3.5, 3.5, 0.22, 0xc9b691); }
  for (const [x, z] of [[24, -222], [46, -203], [70, -243]]) local(x, z, U - 90, y0).chao(-19, 19, -1, 1, 0.2, 0xd8d3c6);
  local(-10, -196, U, y0).chao(-78, 76, -8.5, 8.5, 0.2, 0xa9a49b);
  local(54, -309, U, y0).chao(-38, 38, -8, 8, 0.2, 0xa9a49b);
  for (const [x, z, g] of [[-19.5, -244, U], [3, -270, U], [33.5, -299, U], [57.5, -259, U], [89.5, -228, U], [11, -230, U - 90], [35, -214, U - 90], [51.5, -193.5, U - 90]]) bloco(x, z, g);
  // garagens cobertas, guarita, salão e quadra
  const cobertura = (a, b, l, k = 0xf1efe9) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]), L = local((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, y0); L.caixa(-n / 2, n / 2, -l / 2, l / 2, 2.6, 2.85, k); L.chao(-n / 2, n / 2, -l / 2, l / 2, 0.3, 0x77746f); for (let x = -n / 2 + 1; x < n / 2; x += 7.5) L.caixa(x - 0.12, x + 0.12, -0.12, 0.12, 0, 2.6, 0x8b8b8b); };
  cobertura([-66, -246], [48, -147], 6); cobertura([-48, -248], [54, -158], 6); cobertura([27, -343], [81, -291], 6); cobertura([30, -324], [73, -284], 6); cobertura([60, -170], [80, -190], 7);
  local(-3, -305, U - 90, y0).caixa(-9, 9, -3.5, 3.5, -1, 3.6, BR, LAJE); local(-9, -311, U - 90, y0).caixa(-12, 12, -1.5, 5, 3.6, 4.1, CZ);
  for (const [x, z] of [[88, -204], [99, -252], [60, -284]]) { const L = local(x, z, U, y0); L.caixa(-4, 4, -4, 4, -1, 3, 0x4d4d50, 0x6a6a6c); }
  { const L = local(123, -233, U, y0); L.chao(-15.5, 15.5, -9.5, 9.5, 0.25, 0x4f86a3); L.chao(-13, 13, -7, 7, 0.36, 0x58a06f); L.chao(-0.15, 0.15, -7, 7, 0.46, 0xffffff); L.chao(-13, -9, -4, 4, 0.46, 0xe3c14d); L.chao(9, 13, -4, 4, 0.46, 0xe3c14d); }
  muro([[-73, -248], [52, -140]], 2.7, 0x8d8b88); muro([[-73, -248], [-14, -307]], 2.4, 0xe2dccd); muro([[2, -323], [28, -349], [83, -290], [153, -231]], 2.4, 0xb9b2a4); muro([[52, -140], [153, -231]], 2.2, 0xc4beb1);

  // ── Obra do Residencial Europa II: 6 andares em tijolo, vigas de concreto e vãos ainda sem janela
  poli([[53, -139], [60, -132], [100, -98], [190, -103], [284, -112], [153, -231]], 0.1, 0xb9704a);
  poli([[60, -128], [100, -100], [180, -105], [120, -150]], 0.18, 0xc2875f);
  const obra = (X, Z, g, par) => {
    const L = local(X, Z, g, y0), A = 3.05, H = 6 * A + 0.9, V = 0xb0aaa0, ES = 0x2d2724;
    L.caixa(-17.5, -1.8, -9, 9, -1, H, par, 0xb5b0a6); L.caixa(1.8, 17.5, -9, 9, -1, H, par, 0xb5b0a6); L.caixa(-1.8, 1.8, -5.5, 5.5, -1, H, par, 0xb5b0a6);
    L.caixa(-8, 0, -4, 4, H - 0.1, H + 4.6, 0xb9b3a7); L.caixa(-10, -8, -2.5, 2.5, H - 0.1, H + 2.6, 0xb9b3a7);
    const lados = [[0, [[-17.5, -1.8], [1.8, 17.5]], 9], [1, [[-17.5, -1.8], [1.8, 17.5]], 9], [2, [[-9, 9]], 17.5], [3, [[-9, 9]], 17.5]];
    for (const [f, ts, e] of lados) for (const [a, b] of ts) {
      for (let k = 0; k <= 6; k++) L.face(f, a, b, k * A - 0.22, k * A + 0.18, e + 0.07, V);
      const n = 4, l = (b - a) / n; for (let i = 0; i <= n; i++) { const x = Math.min(b - 0.4, Math.max(a, a + i * l - 0.2)); L.face(f, x, x + 0.4, -1, H, e + 0.08, V); }
      for (let k = 0; k < 6; k++) for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * l, w = i % 3 ? 1 : 0.6; L.face(f, x - w, x + w, k * A + (i % 3 ? 0.95 : 1.4), k * A + 2.4, e + 0.1, ES); }
    }
    for (const f of [0, 1]) for (let k = 0; k < 6; k++) L.face(f, -1, 1, k * A + 0.9, k * A + 2.4, 5.58, ES);
  };
  obra(132, -163, 1, 0xb0634a); obra(155, -196, 1, 0xb99a86);
  { const L = local(158, -122, 0, y0); L.caixa(-8, 8, -6.5, 6.5, -1, 5, 0xd3b3a4, 0xe8e2d4); L.face(0, -3, 1, 0, 3.6, 6.58, 0x7a5a48); }
  cobertura([64, -133], [98, -104], 6, 0xd9d2bd); cobertura([72, -139], [84, -129], 5, 0x4f8768); cobertura([108, -106], [140, -108], 5, 0xcfc8b6);
  for (const [x, z, k] of [[112, -122, 0xc9854f], [118, -124, 0xb9b3a7], [186, -118, 0xb9b3a7], [193, -121, 0xa8a39a], [104, -146, 0xc9854f]]) local(x, z, 20, y0).caixa(-2.4, 2.4, -1.4, 1.4, -0.5, 1.5, k);
  muro([[52, -140], [60, -131], [100, -97], [190, -102], [284, -111]], 2.2, 0xd2cfc8); muro([[153, -231], [284, -111]], 2.4, 0xb9a893);

  // ── Casas da frente da rua: térreas e sobrados modernos, de laje reta
  const [G, P] = d.grade, M = ((G - 1) * P) / 2, alt = (x, z) => { const u = (x + M) / P, v = (z + M) / P, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = (e, f) => d.altura[f * G + e]; return h(i, j) * (1 - a) * (1 - b) + h(i + 1, j) * a * (1 - b) + h(i, j + 1) * (1 - a) * b + h(i + 1, j + 1) * a * b - 1; };
  const m = d.modernas || [], TOM = [0xf0ede6, 0xe3ddd1, 0xd8d5cf, 0xf3f1ec], DET = [0x6d5a4c, 0x55575b, 0x8b6b53, 0x474a4f];
  for (let i = 0; i < m.length; i += 4) {
    const [x, z, a, b] = m.slice(i, i + 4), n = i / 4, L = local(x, z, 44.5, alt(x, z)), s = n % 2 ? 1 : -1, A = a / 2, B = b / 2, k = TOM[n % 4], t = DET[n % 4], alto = n % 3 !== 1;
    L.chao(-A - 2.5, A + 2.5, -B - 2.5, B + 2.5, 0.3, 0xb8b1a4);
    L.caixa(-A, A, -B, B, -1.5, 3.5, k, 0xd6d3cb); for (const f of [0, 1]) L.face(f, -A, A, 3, 3.5, B + 0.07, t); for (const f of [2, 3]) L.face(f, -B, B, 3, 3.5, A + 0.07, t);
    if (alto) { const u = [Math.min(s * A * 0.92, -s * A * 0.15), Math.max(s * A * 0.92, -s * A * 0.15)], h = B * 0.72; L.caixa(u[0], u[1], -h, h, 3.4, 6.7, TOM[(n + 1) % 4], 0xcfccc4); for (const f of [0, 1]) { L.face(f, u[0], u[0] + 1.6, 3.4, 6.7, h + 0.07, t); for (let q = u[0] + 3.2; q < u[1] - 1.4; q += 4) L.face(f, q - 1, q + 1, 4.4, 5.8, h + 0.08, VD); } for (const f of [2, 3]) { const e = f === 2 ? u[1] : -u[0]; L.face(f, -h * 0.5, h * 0.5, 4.3, 5.8, e + 0.08, VD); } }
    for (const f of [0, 1]) for (let q = -A + 2.4, j = 0; q < A - 1.2; q += 4.2, j++) L.face(f, q - 1.1, q + 1.1, j === 1 ? 0 : 1, j === 1 ? 2.5 : 2.3, B + 0.1, j === 1 ? t : VD);
    for (const f of [2, 3]) for (let q = -B + 2.6, j = 0; q < B - 1.4; q += 4.6, j++) L.face(f, q - 1.4, q + 1.4, j ? 1 : 0, 2.4, A + 0.1, j ? VD : t);
    for (const [f, l, e] of [[0, A + 2.5, B + 2.5], [1, A + 2.5, B + 2.5], [2, B + 2.5, A + 2.5], [3, B + 2.5, A + 2.5]]) { const w = 0.1; if (f < 2) L.caixa(-l, l, f ? -e - w : e - w, f ? -e + w : e + w, -1.5, 2, TOM[(n + 2) % 4]); else L.caixa(f === 2 ? e - w : -e - w, f === 2 ? e + w : -e + w, -l, l, -1.5, 2, TOM[(n + 2) % 4]); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const o = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })); sc.add(o); return o;
}

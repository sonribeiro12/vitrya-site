// Avenida em frente ao Condomínio 4: pista dupla com canteiro, rotatória do projeto e ramo sudoeste.
// Eixo da planta: a = ao longo da avenida (leste +), d = para o sul. Medidas em metros.
const RX = -19.3, RD = 106.1, R1 = 18.9, R0 = 9, EIXO = 113.3, LAD = 8.3, LSO = 7.4, FIM = 407;
const RAMO = [[-19.3, 106.1], [-35, 114.5], [-62, 128.5], [-88.9, 142.2], [-112, 149.5], [-139, 153.5], [-183, 161.5], [-205, 171], [-219, 182]];
const PORTAS = [72.3, 209, 332]; // portarias: abertura no canteiro e entrada de carro
const NIV = [[-400, -0.08], [200, -0.08], [250, -0.22], [325, -0.45], [375, -0.65], [412, -0.95]];
const nivel = (a) => { for (let i = 1; i < NIV.length; i++) if (a <= NIV[i][0]) { const [p, u] = NIV[i - 1], [q, v] = NIV[i]; return u + ((v - u) * Math.max(0, a - p)) / (q - p); } return NIV[NIV.length - 1][1]; };
const ASF = 0x666b72, TINTA = 0xf3f2ec, GUIA = 0xe3c65a, GRAMA = 0x7ea552, PASSEIO = 0xd2ccbf, PISO = 0xc9b79a;

// curva suave por pontos, a cada meio metro perto da rotatória
function suave(P, passo) {
  const L = []; for (let i = 0; i < P.length - 1; i++) {
    const [p0, p1, p2, p3] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]], n = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / passo);
    for (let j = 0; j < n; j++) { const t = j / n; L.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3))); }
  }
  L.push(P[P.length - 1]); return comNormal(L);
}
function comNormal(L) { let s = 0; return L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], h = Math.hypot(u, v); if (i) s += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); return { a: p[0], d: p[1], na: -v / h, nd: u / h, s }; }); }

export function avenida3d(T, P, leve) {
  const pos = [], cor = [], c = new T.Color();
  const tri = (k, ...v) => { c.set(k); for (const q of v) { pos.push(...q); cor.push(c.r, c.g, c.b); } };
  const plano = (k, p, q, r, s) => { const n = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]); if (n >= 0) tri(k, p, q, r, p, r, s); else tri(k, p, r, q, p, s, r); };
  const face = (k, p, q, r, s) => tri(k, p, q, r, p, r, s, p, r, q, p, s, r);
  const em = (o, f, h) => { const a = o.a + o.na * f, d = o.d + o.nd * f; return [a, nivel(a) + h, d]; };
  // eixos
  const reto = []; for (let a = RX; a < 32; a += 0.5) reto.push([a, EIXO]); for (let a = 32; a < FIM; a += 1.5) reto.push([a, EIXO]); reto.push([FIM, EIXO]);
  const L = comNormal(reto), S = suave(RAMO, 0.7), C = comNormal([...Array(241)].map((_, i) => [RX + Math.cos((i * Math.PI) / 120), RD + Math.sin((i * Math.PI) / 120)])).map((o, i) => { const t = (i * Math.PI) / 120; return { a: RX, d: RD, na: Math.cos(t), nd: Math.sin(t), s: t * 14 }; });
  // distância até o asfalto de cada peça
  const dL = (a, d) => (a < RX ? 99 : Math.abs(d - EIXO) - LAD), dC = (a, d) => Math.hypot(a - RX, d - RD) - R1;
  const dS = (a, d) => { let m = 1e9; for (let i = 0; i < S.length; i += 3) m = Math.min(m, Math.hypot(a - S[i].a, d - S[i].d)); return m - LSO; };
  const fora = { L: (a, d) => Math.min(dC(a, d), dS(a, d)), S: (a, d) => Math.min(dC(a, d), dL(a, d)), C: (a, d) => Math.min(dL(a, d), dS(a, d)) };
  const fita = (E, f0, f1, h0, k, { h1 = h0, se = null } = {}) => { for (let i = 0; i < E.length - 1; i++) { const p = E[i], q = E[i + 1]; if (se) { const m = em(p, (f0 + f1) / 2, 0), n = em(q, (f0 + f1) / 2, 0); if (!se((m[0] + n[0]) / 2, (m[2] + n[2]) / 2, (p.s + q.s) / 2)) continue; } plano(k, em(p, f0, h0), em(q, f0, h0), em(q, f1, h1), em(p, f1, h1)); } };
  // asfalto
  fita(L, -LAD, LAD, 0, ASF, { se: (a, d) => dC(a, d) > -1.2 }); fita(S, -LSO, LSO, 0.004, ASF, { se: (a, d) => Math.hypot(a - RX, d - RD) > 13 }); fita(C, R0 - 0.2, R1, 0.008, ASF);
  // calçadas com meio-fio e talude de grama
  const porta = (a, d) => d < EIXO && PORTAS.some((p) => Math.abs(a - p) < 7);
  const calcada = (E, f, lado, nome) => {
    const livre = (a, d) => fora[nome](a, d) > 0 && !(nome !== 'S' && porta(a, d));
    fita(E, f, f + 0.22 * lado, 0.15, GUIA, { se: livre }); fita(E, f + 0.22 * lado, f + 2 * lado, 0.15, PASSEIO, { se: livre }); fita(E, f, f + 0.001 * lado, 0, GUIA, { h1: 0.15, se: livre });
    fita(E, f + 2 * lado, f + 5.5 * lado, 0.14, GRAMA, { h1: -1.1, se: (a, d) => fora[nome](a, d) > 1.8 && !porta(a, d) });
  };
  calcada(L, LAD, 1, 'L'); calcada(L, -LAD, -1, 'L'); calcada(S, LSO, 1, 'S'); calcada(S, -LSO, -1, 'S'); calcada(C, R1, 1, 'C');
  for (const p of PORTAS) { const y = nivel(p) + 0.006, z = EIXO - LAD; plano(ASF, [p - 7, y, z - (p > 100 ? 2.6 : 1.2)], [p + 7, y, z - (p > 100 ? 2.6 : 1.2)], [p + 7, y, z + 0.1], [p - 7, y, z + 0.1]); }
  // canteiro central: guia, grama e pontas arredondadas
  const canteiro = (E, s0, s1, w, ponta = w) => {
    const G = E.filter((o) => o.s >= s0 && o.s <= s1), lar = (o) => { const x = Math.min((o.s - s0) / ponta, (s1 - o.s) / w, 1); return w * Math.sqrt(Math.max(0, 1 - (1 - x) ** 2)); };
    for (let i = 0; i < G.length - 1; i++) { const p = G[i], q = G[i + 1], u = lar(p), v = lar(q), m = Math.max(0, u - 0.3), n = Math.max(0, v - 0.3); plano(GRAMA, em(p, -m, 0.17), em(q, -n, 0.17), em(q, n, 0.17), em(p, m, 0.17)); for (const z of [1, -1]) { plano(GUIA, em(p, m * z, 0.18), em(q, n * z, 0.18), em(q, v * z, 0.18), em(p, u * z, 0.18)); face(GUIA, em(p, u * z, 0), em(q, v * z, 0), em(q, v * z, 0.18), em(p, u * z, 0.18)); } }
  };
  const sa = (a) => a - RX, fimS = S[S.length - 1].s, trechos = [[4, PORTAS[0] - 11], [PORTAS[0] + 11, PORTAS[1] - 11], [PORTAS[1] + 11, PORTAS[2] - 11], [PORTAS[2] + 11, 396]];
  trechos.forEach(([a, b], i) => canteiro(L, sa(a), sa(b), 1.7, i ? 1.7 : 7)); canteiro(S, 24, fimS - 14, 1.25, 7);
  // ilha da rotatória
  fita(C, R0 - 0.35, R0, 0.2, GUIA); fita(C, R0, R0 + 0.001, 0.2, GUIA, { h1: 0 }); fita(C, R0 - 1.9, R0 - 0.35, 0.19, PISO); fita(C, 0, R0 - 1.9, 0.62, GRAMA, { h1: 0.24 });
  // pintura
  const traco = (E, f, l, t, v, se) => { const G = []; let z = -1; for (const o of E) { const n = Math.floor(o.s / (t + v)); if (o.s - n * (t + v) <= t) { if (n !== z) { G.push([]); z = n; } G[G.length - 1].push(o); } } for (const g of G) if (g.length > 1) fita(g, f - l / 2, f + l / 2, 0.035, TINTA, { se }); };
  const longeR = (a, d) => dC(a, d) > 7.5 && a < 396;
  for (const f of [5, -5]) traco(L, f, 0.2, 3, 5, longeR); for (const f of [4.3, -4.3]) traco(S, f, 0.2, 3, 5, longeR); traco(C, 14, 0.2, 2.2, 2.2);
  for (const f of [LAD - 0.35, 0.35 - LAD]) fita(L, f - 0.07, f + 0.07, 0.035, TINTA, { se: (a, d) => dC(a, d) > 0.5 && a < 400 && !porta(a, d) });
  for (const f of [LSO - 0.35, 0.35 - LSO]) fita(S, f - 0.07, f + 0.07, 0.035, TINTA, { se: (a, d) => dC(a, d) > 0.5 && dL(a, d) > 0 });
  const faixaP = (E, s, w0, w1) => { const o = E.reduce((m, x) => (Math.abs(x.s - s) < Math.abs(m.s - s) ? x : m)), ta = o.nd, td = -o.na; for (const z of [1, -1]) for (let f = w0; f < w1; f += 1.1) plano(TINTA, ...[[f, 0], [f, 3], [f + 0.55, 3], [f + 0.55, 0]].map(([u, v]) => { const a = o.a + o.na * u * z + ta * v, d = o.d + o.nd * u * z + td * v; return [a, nivel(a) + 0.04, d]; })); };
  faixaP(L, sa(9), 1.8, 7.9); faixaP(L, sa(PORTAS[0] - 15.5), 1.8, 7.9); faixaP(S, 27, 1.5, 6.9);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  const chao = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })); chao.receiveShadow = true; const G = new T.Group(); G.add(chao);

  // peças repetidas: palmeiras, árvores, postes e carros
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  const pinta = (x, k) => { const y = x.index ? x.toNonIndexed() : x, n = y.attributes.position.count, a = new Float32Array(n * 3); c.set(k); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); y.setAttribute('color', new T.Float32BufferAttribute(a, 3)); for (const u of ['uv']) y.deleteAttribute(u); return y; };
  const junta = (l) => T.mergeGeometries(l.map(([x, k]) => pinta(x, k))), caixa = (w, h, l, x, y, z) => new T.BoxGeometry(w, h, l).translate(x, y, z);
  const folhas = () => { const p = []; for (let i = 0; i < 9; i++) { const t = (i / 9) * 6.283, s = Math.sin(t), k = Math.cos(t), pt = (r, y, w) => [r * k - w * s, y, r * s + w * k], A = [pt(0, 4.6, 0), pt(1.1, 5.1, 0.32), pt(1.1, 5.1, -0.32), pt(2.3, 4.2, 0)]; p.push(...A[0], ...A[1], ...A[2], ...A[1], ...A[3], ...A[2]); } const x = new T.BufferGeometry(); x.setAttribute('position', new T.Float32BufferAttribute(p, 3)); x.computeVertexNormals(); return x; };
  const PALM = junta([[new T.CylinderGeometry(0.11, 0.2, 4.7, 6).translate(0, 2.35, 0), 0x9a8468], [folhas(), 0x5f8f3f]]);
  const ARV = junta([[new T.CylinderGeometry(0.12, 0.17, 1.9, 5).translate(0, 0.95, 0), 0x7a6148], [new T.IcosahedronGeometry(1.75, 1).scale(1, 0.92, 1).translate(0, 3.2, 0), 0x5a8a3e]]);
  const POSTE = junta([[new T.CylinderGeometry(0.07, 0.11, 7.6, 6).translate(0, 3.8, 0), 0xaab0b5], [caixa(0.1, 0.08, 3.4, 0, 7.5, 0), 0xaab0b5], [caixa(0.26, 0.1, 0.7, 0, 7.45, 1.8), 0xf2f0e6], [caixa(0.26, 0.1, 0.7, 0, 7.45, -1.8), 0xf2f0e6]]);
  const ARB = junta([[new T.IcosahedronGeometry(0.6, 1).scale(1, 0.75, 1).translate(0, 0.35, 0), 0xc9553d]]);
  const CARRO = junta([[caixa(4.1, 0.75, 1.75, 0, 0.62, 0), 0xffffff], [caixa(2.2, 0.55, 1.5, -0.15, 1.25, 0), 0x3b4a58], [caixa(0.62, 0.55, 1.8, 1.25, 0.3, 0), 0x1d1f22], [caixa(0.62, 0.55, 1.8, -1.25, 0.3, 0), 0x1d1f22]]);
  const poe = (x, lista) => { const o = new T.InstancedMesh(x, mat, lista.length); lista.forEach(([a, d, giro = 0, e = 1, h = 0.15, k = 0xffffff], i) => { o.setMatrixAt(i, m4.compose(new T.Vector3(a, nivel(a) + h, d), q.setFromAxisAngle(up, giro), new T.Vector3(e, e, e))); o.setColorAt(i, c.set(k)); }); o.castShadow = true; G.add(o); };
  const palm = [[RX, RD, 0, 1.45, 0.5]], poste = [], arv = [], arb = [];
  for (let i = 0; i < 5; i++) { const t = i * 1.2566 + 0.3; palm.push([RX + 4.3 * Math.cos(t), RD + 4.3 * Math.sin(t), t, 1.05, 0.35]); } for (let i = 0; i < 22; i++) { const t = i * 0.2856; arb.push([RX + 6.3 * Math.cos(t), RD + 6.3 * Math.sin(t), t, 0.9, 0.2]); }
  trechos.forEach(([a0, a1]) => { let i = 0; for (let a = a0 + 9; a < a1 - 5; a += 9, i++) (i % 3 === 1 ? poste : palm).push([a, EIXO, i, i % 3 === 1 ? 1 : 0.9 + (i % 4) * 0.06, 0.15]); });
  for (let s = 34, i = 0; s < fimS - 20; s += 10, i++) { const o = S.find((x) => x.s >= s); (i % 3 === 1 ? poste : palm).push([o.a, o.d, i % 3 === 1 ? Math.atan2(o.na, o.nd) : i, i % 3 === 1 ? 1 : 0.9, 0.15]); }
  for (let a = 6; a < 92; a += 11) arv.push([a, EIXO + LAD + 3.4, a, 0.85 + (a % 3) * 0.1, -0.3]); for (let s = 36; s < fimS - 8; s += 12) { const o = S.find((x) => x.s >= s); arv.push([o.a + o.na * (LSO + 3.3), o.d + o.nd * (LSO + 3.3), s, 0.85 + (s % 5) * 0.06, -0.3]); }
  const carros = [[31, 108.6, 0, 1, 0, 0xf4f4f2], [96, 106.8, 0, 1, 0, 0x9b1f24], [160, 109.8, 0, 1, 0, 0xc9ced3], [47, 118, 0, 1, 0, 0x1d3f73], [128, 119.8, 0, 1, 0, 0xf4f4f2], [262, 117.4, 0, 1, 0, 0x2f3439], [300, 108, 0, 1, 0, 0xf4f4f2], [RX + 1, RD + 16.4, 0, 1, 0, 0xc9ced3]];
  poe(PALM, palm); poe(POSTE, poste); poe(ARV, arv); poe(ARB, arb); poe(CARRO, carros);
  P.add(G); return G;
}

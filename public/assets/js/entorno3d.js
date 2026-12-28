// Entorno real das maquetes: terreno, ruas, casas e mata reconstruídos do voo de drone de 23/12/2026.
// Arquivo .bin: nº de vértices, nº de índices, caixa (6 floats), tamanho dos dois blocos compactados (meshoptimizer):
// vértices de 12 bytes (posição 3 x uint16, textura 2 x uint16, sobra) e índices uint32.
import { MeshoptDecoder } from './vendor/meshopt-decoder.js';
export async function entorno(T, sc, R, nome, leve) {
  const base = `/assets/3d/${nome}`, ver = nome === 'primavera' ? 4 : 3; // subir quando os arquivos de assets/3d mudarem
  const [buf, foto, longe, mapa] = await Promise.all([
    fetch(`${base}-v2${leve ? '-m' : ''}.bin?v=${ver}`).then((r) => { if (!r.ok) throw new Error(`entorno ${r.status}`); return r.arrayBuffer(); }),
    new T.TextureLoader().loadAsync(`${base}-v2${leve ? '-m' : ''}.webp?v=${ver}`),
    fetch(`${base}-longe.json?v=${ver}`).then((r) => { if (!r.ok) throw new Error(`entorno ${r.status}`); return r.json(); }),
    new T.TextureLoader().loadAsync(`${base}-longe${leve ? '-m' : ''}.webp?v=${ver}`),
    MeshoptDecoder.ready,
  ]);
  const v = new DataView(buf), n = v.getUint32(0, true), ni = v.getUint32(4, true), cx = [...Array(6)].map((_, i) => v.getFloat32(8 + i * 4, true));
  const tv = v.getUint32(32, true), ti = v.getUint32(36, true), b = new Uint8Array(n * 12), idx = new Uint8Array(ni * 4);
  MeshoptDecoder.decodeVertexBuffer(b, n, 12, new Uint8Array(buf, 40, tv)); MeshoptDecoder.decodeIndexBuffer(idx, ni, 4, new Uint8Array(buf, 40 + tv, ti));
  const p = new Uint16Array(b.buffer), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), nor = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = cx[i % 3] + (p[Math.floor(i / 3) * 6 + (i % 3)] / 65535) * (cx[3 + (i % 3)] - cx[i % 3]);
  for (let i = 0; i < n * 2; i++) uv[i] = p[(i >> 1) * 6 + 3 + (i & 1)] / 65535;
  for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1; // a foto já traz a sombra do dia do voo; a luz só acompanha a hora
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setIndex(Array.from(new Uint32Array(idx.buffer)));
  foto.colorSpace = T.SRGBColorSpace; foto.anisotropy = Math.min(4, R.capabilities.getMaxAnisotropy());
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: foto, color: new T.Color(1.25, 1.25, 1.25) })); m.receiveShadow = true; m.position.y = -0.3; sc.add(m);
  bairro(T, sc, longe, mapa, leve); return longe;
}

// Ritmo do desenho: enquanto a maquete se mexe, a imagem fica um pouco menor para não travar; parou, volta à nitidez cheia.
export function ritmo(R, max) {
  const cheio = Math.min(devicePixelRatio, max); let teto = cheio, e = Math.min(cheio, 1.25), atual = cheio, soma = 0, n = 0, ult = 0;
  return (ts, mexendo) => {
    if (mexendo && ult && ts - ult < 600) { soma += ts - ult; if (++n === 8) { const m = soma / 8; if (m > 24) { teto = e; e = Math.max(0.7, e * 0.82); } else if (m < 18) e = Math.min(teto, e * 1.12); soma = n = 0; } }
    ult = mexendo ? ts : 0; const v = mexendo ? e : cheio; if (v !== atual) { atual = v; R.setPixelRatio(v); }
  };
}
// Céu: claro no horizonte, mais azul no alto. A cor acompanha a hora.
export function ceu3d(T, sc) {
  const g = new T.SphereGeometry(1800, 24, 16), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, p.getY(i) / 1800) * 1.5) ** 0.8; c.set([1 - 0.5 * t, 1 - 0.27 * t, 1 - 0.04 * t], i * 3); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const o = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false, depthWrite: false })); o.renderOrder = -1; o.frustumCulled = false; sc.add(o); return o.material.color;
}

// Peças das casas: cada quadrilátero leva a sua cor (branco = recebe a cor da casa).
function peca(T, quads) {
  const p = [], c = []; for (const [k, ...v] of quads) for (const i of v.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) { p.push(...v[i]); c.push(...k); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const B = [1, 1, 1], VID = [0.2, 0.26, 0.32], POR = [0.42, 0.28, 0.19];
// quadro vertical numa das 4 faces: f = face, de a até b na horizontal, de y0 até y1, afastado e
const quadro = (k, f, a, b, y0, y1, e = 0.5) => [k, ...[[a, y0], [b, y0], [b, y1], [a, y1]].map(([u, y]) => (f === 0 ? [u, y, e] : f === 1 ? [e, y, -u] : f === 2 ? [-u, y, -e] : [-e, y, u]))];
const casaGeo = (T, leve) => peca(T, [0, 1, 2, 3].flatMap((f) => [quadro(B, f, -0.5, 0.5, -0.3, 2.7), ...(leve ? [] : [quadro(VID, f, -0.34, -0.14, 1, 2.1, 0.506), f % 2 ? quadro(VID, f, 0.12, 0.32, 1, 2.1, 0.506) : quadro(POR, f, 0.1, 0.23, 0, 2.1, 0.506)])]));
const telhado = (T, c) => { const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], d = [0.5, 0, -0.5], e = [-0.5, 0, -0.5], m = [0, 1, c], n = [0, 1, -c]; return peca(T, [[B, a, b, m], [B, b, d, n, m], [B, d, e, n], [B, e, a, m, n]]); };
const muroGeo = (T) => peca(T, [0, 1, 2, 3].flatMap((f) => [quadro(B, f, -0.5, 0.5, -0.4, 1.9), quadro(B, f, 0.5, -0.5, -0.4, 1.9)]));

// Mais longe, onde o drone só viu de lado: chão pintado, casas e árvores em volume, cada uma no lugar em que existe.
function bairro(T, sc, d, mapa, leve) {
  const [G, P] = d.grade, M = ((G - 1) * P) / 2, alt = (x, z) => d.altura[Math.min(G - 1, Math.max(0, Math.round((z + M) / P))) * G + Math.min(G - 1, Math.max(0, Math.round((x + M) / P)))] - 1;
  const g = new T.PlaneGeometry(2 * M, 2 * M, G - 1, G - 1).rotateX(-Math.PI / 2), a = g.attributes.position; for (let i = 0; i < G * G; i++) a.setY(i, d.altura[i] - 1);
  mapa.colorSpace = T.SRGBColorSpace; const chao = new T.Mesh(g, new T.MeshLambertMaterial({ map: mapa })); chao.receiveShadow = true; sc.add(chao);
  const mat = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), liso = new T.MeshLambertMaterial({ color: 0xffffff }), q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), d.giro), q0 = new T.Quaternion(), m = new T.Matrix4(), pos = new T.Vector3(), tam = new T.Vector3(), cor = new T.Color();
  const ale = (i) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
  // cada peça guarda as posições por setor de 450 m; setor fora da tela não é desenhado
  const grupo = (geo, mt = mat) => { const S = new Map(); return { por(x, y, z, giro, w, h, l, c, k = 1) { const s = Math.floor((x + 900) / 450) * 9 + Math.floor((z + 900) / 450); (S.get(s) || S.set(s, []).get(s)).push([x, y, z, giro, w, h, l, c, k]); }, solta() { for (const l of S.values()) { const o = new T.InstancedMesh(geo, mt, l.length); l.forEach(([x, y, z, giro, w, h, p, c, k], i) => { o.setMatrixAt(i, m.compose(pos.set(x, y, z), giro, tam.set(w, h, p))); o.setColorAt(i, cor.set(c).multiplyScalar(k)); }); o.computeBoundingSphere(); sc.add(o); } } }; };
  const parede = grupo(casaGeo(T, leve)), paredeL = grupo(casaGeo(T, true)), teto = grupo(telhado(T, 0.2)), oitao = grupo(telhado(T, 0.5)), muro = grupo(muroGeo(T)), copa = grupo(new T.IcosahedronGeometry(1, leve ? 0 : 1), liso), copaL = grupo(new T.IcosahedronGeometry(1, 0), liso);
  const gp = d.galpoes || [], TELHA = [0xb86a45, 0xa65a3a, 0xc07a55, 0xcac6bd, 0xa9a7a2], PAREDE = [0xefe8da, 0xe4dccb, 0xf4f1ea, 0xd9cdb8];
  for (let i = 0; i < d.casas.length / 3; i++) {
    const [x, z, c] = d.casas.slice(i * 3, i * 3 + 3), w = 7.4 + ale(i) * 2, l = 7.8 + ale(i + 0.5) * 2.4, y = alt(x, z), perto = x * x + z * z < 160000;
    (perto ? parede : paredeL).por(x, y, z, q, w, 1, l, PAREDE[i % 4]);
    (c > 2 || i % 3 === 0 ? oitao : teto).por(x, y + 2.65, z, q, w + 1.2, c < 3 ? 2 : 0.8, l + 1.2, TELHA[c]);
    if (!leve && perto) muro.por(x, y, z, q, w + 2.2, 1, l + 4.6, PAREDE[(i + 1) % 4], 0.92);
  }
  for (let i = 0; i < gp.length; i += 6) { // galpões do canteiro: comprimento no eixo da cumeeira
    const [x, z, c, l, h, gr] = gp.slice(i, i + 6), y = alt(x, z), qg = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2 - (gr * Math.PI) / 180);
    paredeL.por(x, y, z, qg, l, h / 2.7, c, 0xe9e9e6); oitao.por(x, y + h - 0.05, z, qg, l + 1, h * 0.25, c + 1, 0xf1f1ee);
  }
  const VERDE = [0x4a6a38, 0x587c40, 0x426032, 0x668a48], CEL = leve ? 9 : 6, NC = Math.ceil(1800 / CEL) + 1, tem = new Uint8Array(NC * NC);
  for (let i = 0, k = 0; i < d.arvores.length; i += 3) {
    const [x, z, mata] = d.arvores.slice(i, i + 3), n = i / 3;
    if (mata) { const u = (x + 900) / CEL, v = (z + 900) / CEL, r = 8.5 / CEL; for (let b = Math.ceil(v - r); b <= v + r; b++) for (let e = Math.ceil(u - r); e <= u + r; e++) if (b >= 0 && e >= 0 && b < NC && e < NC && Math.hypot(e - u, b - v) <= r) tem[b * NC + e] = 1; continue; }
    if (leve && k++ % 2) continue;
    const r = 2.6 * (0.8 + ale(n) * 0.4); (x * x + z * z < 67600 ? copa : copaL).por(x, alt(x, z) + 2.25, z, q0, r, 2.25, r, VERDE[n % 4]);
  }
  for (const o of [parede, paredeL, teto, oitao, muro, copa, copaL]) o.solta();
  // mata: uma superfície só, ondulada como as copas vistas de cima
  const idv = new Int32Array(NC * NC).fill(-1), vp = [], vc = [], vi = [], borda = (e, b) => { for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (!tem[Math.min(NC - 1, Math.max(0, b + y)) * NC + Math.min(NC - 1, Math.max(0, e + x))]) return true; return false; };
  const vert = (e, b) => {
    const k = b * NC + e; if (idv[k] >= 0) return idv[k]; const r = ale(k), s = ale(k + 0.37), x = e * CEL - 900 + (r - 0.5) * CEL * 0.7, z = b * CEL - 900 + (s - 0.5) * CEL * 0.7, on = Math.sin(x * 0.045) * Math.cos(z * 0.038), t = !tem[k] ? 0 : (borda(e, b) ? 0.72 : 1) * (9.5 + on * 1.6 + (r + s - 1) * 5.5);
    cor.set(0x47603a).lerp(new T.Color(0x71904c), Math.min(1, Math.max(0, 0.35 + (r + s - 1) * 0.75 + on * 0.22))).multiplyScalar(t ? 1 : 0.55); vp.push(x, alt(x, z) + t, z); vc.push(cor.r, cor.g, cor.b); return (idv[k] = vp.length / 3 - 1);
  };
  for (let b = 0; b < NC - 1; b++) for (let e = 0; e < NC - 1; e++) { const k = b * NC + e; if (!(tem[k] || tem[k + 1] || tem[k + NC] || tem[k + NC + 1])) continue; const [p, r, s, t] = [vert(e, b), vert(e + 1, b), vert(e, b + 1), vert(e + 1, b + 1)]; if ((e + b) % 2) vi.push(p, s, r, r, s, t); else vi.push(p, s, t, p, t, r); }
  if (vi.length) { const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(vp, 3)); f.setAttribute('color', new T.Float32BufferAttribute(vc, 3)); f.setIndex(vi); f.computeVertexNormals(); sc.add(new T.Mesh(f, mat)); }
}

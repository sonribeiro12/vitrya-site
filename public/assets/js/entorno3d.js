// Entorno real das maquetes: terreno, ruas, casas e mata reconstruídos do voo de drone de 23/12/2026.
// Arquivo .bin: nº de vértices, nº de índices, caixa (6 floats), tamanho dos dois blocos compactados (meshoptimizer):
// vértices de 12 bytes (posição 3 x uint16, textura 2 x uint16, sobra) e índices uint32.
import { MeshoptDecoder } from './vendor/meshopt-decoder.js';
export async function entorno(T, sc, R, nome, leve) {
  const base = `/assets/3d/${nome}`;
  const [buf, foto, longe, mapa] = await Promise.all([
    fetch(`${base}-v2${leve ? '-m' : ''}.bin`).then((r) => { if (!r.ok) throw new Error(`entorno ${r.status}`); return r.arrayBuffer(); }),
    new T.TextureLoader().loadAsync(`${base}-v2${leve ? '-m' : ''}.webp`),
    fetch(`${base}-longe.json`).then((r) => { if (!r.ok) throw new Error(`entorno ${r.status}`); return r.json(); }),
    new T.TextureLoader().loadAsync(`${base}-longe${leve ? '-m' : ''}.webp`),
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
  foto.colorSpace = T.SRGBColorSpace; foto.anisotropy = R.capabilities.getMaxAnisotropy();
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: foto, color: new T.Color(1.25, 1.25, 1.25) })); m.receiveShadow = true; m.position.y = -0.3; sc.add(m);
  bairro(T, sc, longe, mapa, leve);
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
  const lam = (vc = false) => new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: vc }), q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), d.giro), q0 = new T.Quaternion(), m = new T.Matrix4(), pos = new T.Vector3(), tam = new T.Vector3(), cor = new T.Color();
  const ale = (i) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
  const gp = d.galpoes || [], ng = gp.length / 6, nc = d.casas.length / 3, parede = new T.InstancedMesh(casaGeo(T, leve), lam(true), nc), teto = new T.InstancedMesh(telhado(T, 0.2), lam(true), nc), oitao = new T.InstancedMesh(telhado(T, 0.5), lam(true), nc + ng), paredao = new T.InstancedMesh(casaGeo(T, true), lam(true), ng), muro = new T.InstancedMesh(muroGeo(T), lam(true), leve ? 0 : nc);
  let nt = 0, no = 0;
  const TELHA = [0xb86a45, 0xa65a3a, 0xc07a55, 0xcac6bd, 0xa9a7a2], PAREDE = [0xefe8da, 0xe4dccb, 0xf4f1ea, 0xd9cdb8];
  for (let i = 0; i < nc; i++) {
    const [x, z, c] = d.casas.slice(i * 3, i * 3 + 3), w = 7.4 + ale(i) * 2, l = 7.8 + ale(i + 0.5) * 2.4, y = alt(x, z);
    parede.setMatrixAt(i, m.compose(pos.set(x, y, z), q, tam.set(w, 1, l))); parede.setColorAt(i, cor.set(PAREDE[i % 4]));
    const o = c > 2 || i % 3 === 0, t = o ? oitao : teto, k = o ? no++ : nt++;
    t.setMatrixAt(k, m.compose(pos.set(x, y + 2.65, z), q, tam.set(w + 1.2, c < 3 ? 2 : 0.8, l + 1.2))); t.setColorAt(k, cor.set(TELHA[c]));
    if (!leve) { muro.setMatrixAt(i, m.compose(pos.set(x, y, z), q, tam.set(w + 2.2, 1, l + 4.6))); muro.setColorAt(i, cor.set(PAREDE[(i + 1) % 4]).multiplyScalar(0.92)); }
  }
  for (let i = 0; i < ng; i++) { // galpões do canteiro: comprimento no eixo da cumeeira
    const [x, z, c, l, h, gr] = gp.slice(i * 6, i * 6 + 6), y = alt(x, z), qg = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2 - (gr * Math.PI) / 180);
    paredao.setMatrixAt(i, m.compose(pos.set(x, y, z), qg, tam.set(l, h / 2.7, c))); paredao.setColorAt(i, cor.set(0xe9e9e6));
    oitao.setMatrixAt(no, m.compose(pos.set(x, y + h - 0.05, z), qg, tam.set(l + 1, h * 0.25, c + 1))); oitao.setColorAt(no++, cor.set(0xf1f1ee));
  }
  teto.count = nt; oitao.count = no;
  const arv = []; for (let i = 0, k = 0; i < d.arvores.length; i += 3) { const mata = d.arvores[i + 2]; if (leve && k++ % 2) continue; arv.push([d.arvores[i], d.arvores[i + 1], mata]); }
  const copa = new T.InstancedMesh(new T.IcosahedronGeometry(1, leve ? 0 : 1), lam(), arv.length), VERDE = [0x4a6a38, 0x587c40, 0x426032, 0x668a48];
  arv.forEach(([x, z, mata], i) => { const r = (mata ? (leve ? 8.6 : 6.4) : 2.6) * (0.8 + ale(i) * 0.4), h = mata ? 8.5 + ale(i + 0.3) * 4 : 3; copa.setMatrixAt(i, m.compose(pos.set(x, alt(x, z) + h * 0.75, z), q0, tam.set(r, h * 0.75, r))); copa.setColorAt(i, cor.set(VERDE[i % 4])); });
  for (const o of [parede, paredao, teto, oitao, muro, copa]) { o.frustumCulled = false; sc.add(o); }
}

// Maquete interativa do Parque Primavera: prédios, sol e escolha de apartamento.
// Mesma base da maquete do Condomínio 4 (cond4.js), com os 28 blocos de 4 apartamentos por andar.
import * as T from './vendor/three-vitrya.js';
import { entorno, ritmo, ceu3d } from './entorno3d.js?v=4';
import { vizinhosPP } from './vizinhos-pp.js?v=1';
import { BLOCOS, FACES, GIRO, POS, UW, UD, MEIO, ESC, X0, Y0, px, face, ponta, apto, fase, ladoDe, sol, bateSol, horarios, nascePoe, hora } from './pp-dados.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = $('[data-c4]'), palco = $('[data-c4-palco]'), TH = GIRO * Math.PI / 180;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, leve = matchMedia('(max-width: 900px)').matches;
const est = { filtro: 'todos', bloco: null, andar: 1, final: null, data: new Date(), h: 8.5, cores: false, modo: 'sol', tocando: false };
const TOTAL = BLOCOS.length * 16, ORDEM = ['manha', 'tarde'];

// Espelho de vendas da ViaSul. Sem o arquivo, a página não afirma nada sobre disponibilidade.
let situ = null;
const fora = (b, a, f) => !!situ && !situ.disponiveis[b]?.includes(String(apto(a, f)));
const conferido = () => { const d = new Date(situ.atualizado), o = { timeZone: 'America/Cuiaba' }; return `${d.toLocaleDateString('pt-BR', o)} às ${d.toLocaleTimeString('pt-BR', { ...o, hour: '2-digit', minute: '2-digit' })}`; };
const livres = (teste) => { let n = 0; for (const b of BLOCOS) for (let a = 1; a < 5; a++) for (let f = 1; f < 5; f++) if (teste(b.n, f, a) && !fora(b.n, a, f)) n++; return n; };
const parecidos = () => {
  const k = face(est.bloco, est.final), l = [];
  for (const b of BLOCOS) for (let a = 1; a < 5; a++) for (let f = 1; f < 5; f++) if (face(b.n, f) === k && !fora(b.n, a, f)) l.push({ b: b.n, a, f, p: (b.n === est.bloco ? 0 : 10) + Math.abs(a - est.andar) * 3 + Math.abs(b.n - est.bloco) * 0.1 });
  return l.sort((x, y) => x.p - y.p).slice(0, 3);
};
async function buscarSituacao() {
  try {
    const x = await fetch(`/assets/pp-situacao.json?v=${Date.now()}`, { cache: 'no-store' }); if (!x.ok) return; const j = await x.json(); if (!j.disponiveis || !j.atualizado) return; situ = j;
    const n = livres(() => true); $('[data-c4-situacao]').hidden = false; $('[data-c4-livres]').textContent = `${n} de ${TOTAL} disponíveis`; $('[data-c4-quando]').textContent = `Conferido em ${conferido()}`;
    $$('[data-filtro]').forEach((b) => { $('small', b).textContent = `${livres((bl, f) => face(bl, f) === b.dataset.filtro)} disponíveis`; });
    const lista = BLOCOS.flatMap((b) => (situ.disponiveis[b.n] || []).map((u) => [b.n, +u])).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    $('[data-c4-modos]').hidden = false;
    $('[data-c4-lista]').innerHTML = lista.map(([b, u]) => `<button type="button" data-apto="${b}-${u}" aria-label="Bloco ${b}, apartamento ${u}, disponível">Bl. ${b} · ${u}</button>`).join('');
    $$('[data-bloco]').forEach((b) => { const q = situ.disponiveis[b.dataset.bloco]?.length || 0; if (q) { b.insertAdjacentHTML('beforeend', `<i aria-hidden="true">${q}</i>`); b.setAttribute('aria-label', `Bloco ${b.dataset.bloco}, ${q} ${q > 1 ? 'disponíveis' : 'disponível'}`); } else b.classList.add('lotado'); });
    $('[data-c4-mapa]').innerHTML = BLOCOS.map((b) => `<article><h3>Bloco ${b.n}<small>${livres((x) => x === b.n)} de 16 disponíveis</small></h3><div class="c4-grade pp-grade">${[4, 3, 2, 1].flatMap((a) => [1, 2, 3, 4].map((f) => { const ind = fora(b.n, a, f), n = apto(a, f); return `<button type="button" data-apto="${b.n}-${n}"${ind ? ' class="ind"' : ''} aria-label="Bloco ${b.n}, apartamento ${n}, ${ind ? 'indisponível' : 'disponível'}">${n}</button>`; })).join('')}</div></article>`).join('');
    $('[data-c4-secmapa]').hidden = false; $('[data-c4-quando2]').textContent = conferido();
    cena?.marcar(lista); painel(); cena?.pintar();
    if (location.hash === '#disponibilidade') modo('disp');
  } catch { /* sem conexão: segue sem a situação */ }
}

function modo(m) { est.modo = m; $$('[data-modo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === m))); palco.classList.toggle('disp', m === 'disp'); painel(); cena?.pintar(); }

// ── Painel (funciona mesmo sem 3D) ────────────────────────────────────────
const nomeApto = () => `Bloco ${est.bloco}, apartamento ${apto(est.andar, est.final)}`;
const linkApto = () => `${location.origin}${location.pathname}#bloco-${est.bloco}-apto-${apto(est.andar, est.final)}`;
const ESTACOES = [['Verão', 11, 21], ['Outono e primavera', 2, 20], ['Inverno', 5, 21]];
const TEXTO = {
  manha: 'Recebe o sol da manhã e fica na sombra à tarde, o período mais quente do dia.',
  tarde: 'Manhã na sombra. O sol chega perto do meio-dia e vai até o fim da tarde. No inverno, entra já no meio da manhã.',
};
const faixas = (k, m, d) => horarios(new Date(est.data.getFullYear(), m, d), FACES[k].az);
const fila = (b, r) => [1, 2, 3, 4].filter((f) => POS[ladoDe(b)][f][1] === r).sort((x, y) => POS[ladoDe(b)][x][0] - POS[ladoDe(b)][y][0]);

function planta() {
  const b = est.bloco, caixa = $('[data-c4-planta]');
  if (!b) { caixa.innerHTML = ''; return; }
  const cel = (f) => {
    const k = face(b, f), n = apto(est.andar, f), ind = fora(b, est.andar, f), apaga = est.filtro !== 'todos' && est.filtro !== k;
    return `<button type="button" class="c4-ap${apaga ? ' fora' : ''}${ind ? ' ind' : ''}" data-final="${f}" style="--c:${est.modo === 'disp' ? '#2f9e62' : FACES[k].cor}" aria-pressed="${est.final === f}" aria-label="Apartamento ${n}, ${FACES[k].nome}${ind ? ', indisponível' : ''}"><b>${n}</b><small>${ind ? 'Indisponível' : est.modo === 'disp' ? 'Disponível' : FACES[k].curto}</small></button>`;
  };
  caixa.innerHTML = `<p class="c4-lado">Lado noroeste: sol da tarde</p>
    <div class="c4-fila pp-fila">${fila(b, 0).map(cel).join('')}</div>
    <div class="c4-corredor">Escada e hall${ladoDe(b) === 'so' ? '' : ` · colado ao bloco ${ladoDe(b) === 'esq' ? b + 1 : b - 1}`}</div>
    <div class="c4-fila pp-fila">${fila(b, 1).map(cel).join('')}</div>
    <p class="c4-lado">Lado sudeste: sol da manhã</p>`;
}
function ficha() {
  const cx = $('[data-c4-ficha]');
  if (!est.final) { cx.hidden = true; return; }
  const k = face(est.bloco, est.final), F = FACES[k], n = apto(est.andar, est.final), ind = fora(est.bloco, est.andar, est.final);
  cx.hidden = false; cx.style.setProperty('--c', F.cor);
  cx.innerHTML = `<p class="c4-selos"><span class="c4-sel">${F.nome}</span>${situ ? `<span class="c4-disp${ind ? ' ind' : ''}">${ind ? 'Indisponível' : 'Disponível'}</span>` : ''}</p><h3>Bloco ${est.bloco} · Apto ${n}</h3>
    <p class="c4-meta">${est.andar === 1 ? 'Térreo' : `${est.andar}º pavimento`} · ${fase(est.bloco)}ª fase${ponta(est.bloco, est.final) ? ' · Apartamento de ponta' : ''}</p><p>${TEXTO[k]}</p>
    <table><caption>Sol direto na fachada</caption><tbody>${ESTACOES.map(([nm, m, d]) => {
      const l = faixas(k, m, d);
      return `<tr><th scope="row">${nm}</th><td>${l.length ? l.map(([a, z]) => `${hora(a)} às ${hora(z)}`).join('<br>') : 'Sombra'}</td></tr>`; }).join('')}</tbody></table>
    <div class="c4-acoes"><button type="button" class="botao azul" data-c4-janela>Ver da janela</button>${ind ? `<div class="c4-parecidos"><p>Disponíveis com o mesmo sol, perto deste andar:</p>${parecidos().map((x) => `<button type="button" data-ir="${x.b}-${x.a}-${x.f}">Bloco ${x.b} · ${apto(x.a, x.f)}</button>`).join('') || '<p>Nenhum no momento.</p>'}</div>` : '<a class="botao whats" data-c4-zap target="_blank" rel="noopener">Enviar no WhatsApp</a>'}<button type="button" class="c4-copiar" data-c4-copiar>Copiar link deste apartamento</button></div>`;
  const ver = faixas(k, 11, 21), inv = faixas(k, 5, 21), tx = (l) => (l.length ? l.map(([a, z]) => `${hora(a)} às ${hora(z)}`).join(' e ') : 'sombra');
  if (!ind) $('[data-c4-zap]').href = `https://wa.me/?text=${encodeURIComponent(`*Parque Primavera, ViaSul*\n${nomeApto()} (${est.andar === 1 ? 'térreo' : `${est.andar}º pavimento`})\n${F.nome}\n\n${TEXTO[k]}\nSol direto no verão: ${tx(ver)}\nSol direto no inverno: ${tx(inv)}\n${situ ? `Disponível na conferência de ${conferido()}\n` : ''}\nVeja na maquete: ${linkApto()}`)}`;
  if (!cena) $('[data-c4-janela]').hidden = true;
}
function painel() {
  $$('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === est.filtro)));
  $$('[data-bloco]').forEach((b) => { const n = +b.dataset.bloco; b.setAttribute('aria-pressed', String(n === est.bloco)); });
  $('[data-c4-bloco]').hidden = !est.bloco; $('[data-c4-dica]').hidden = !!est.bloco;
  if (est.bloco) { $('[data-c4-titulo]').textContent = `Bloco ${est.bloco}`; $('[data-c4-resto]').textContent = situ ? `${livres((b) => b === est.bloco)} de 16 disponíveis` : `${fase(est.bloco)}ª fase`; }
  $$('[data-andar]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.andar === est.andar)));
  planta(); ficha();
}
function endereco() {
  const h = est.final ? `#bloco-${est.bloco}-apto-${apto(est.andar, est.final)}` : est.bloco ? `#bloco-${est.bloco}` : location.pathname;
  history.replaceState(null, '', h);
}
function escolher({ bloco = est.bloco, andar = est.andar, final = null }, voar = true) {
  const mudou = bloco !== est.bloco; Object.assign(est, { bloco, andar, final });
  painel(); endereco(); if (cena) { cena.pintar(); if (voar && bloco && (mudou || final)) cena.irBloco(); }
}

// ── Hora e data ───────────────────────────────────────────────────────────
const DIRS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
function tempo() {
  const s = sol(est.data, est.h), [a, b] = nascePoe(est.data), m = est.h * 60;
  $('[data-c4-hora]').textContent = hora(m); $('[data-c4-range]').value = est.h;
  $('[data-c4-range]').setAttribute('aria-valuetext', hora(m));
  const luz = ORDEM.filter((k) => bateSol(s, FACES[k].az));
  $('[data-c4-frase]').textContent = s.alt <= 0 ? `Sol abaixo do horizonte. Nasce às ${hora(a)} e se põe às ${hora(b)}.`
    : `Sol ${s.alt > 75 ? 'quase a pino' : 'vindo do ' + DIRS[Math.round(s.az / 45) % 8]}. ${luz.length ? `Recebe luz direta agora: lado ${luz.map((k) => FACES[k].curto.toLowerCase()).join(' e ')}.` : 'Nenhum dos dois lados recebe sol direto agora.'}`;
  $$('[data-filtro]').forEach((x) => x.classList.toggle('luz', luz.includes(x.dataset.filtro)));
  const r = $('[data-c4-range]'), p = (v) => `${((v / 60 - r.min) / (r.max - r.min)) * 100}%`;
  r.style.background = `linear-gradient(90deg,#16294f ${p(a - 20)},#f2a25c ${p(a + 15)},#ffd978 ${p(a + 100)},#ffe9a8 50%,#ffd978 ${p(b - 100)},#ee7d47 ${p(b - 10)},#16294f ${p(b + 25)})`;
  if (cena) cena.luz(s);
}
function dia(d) { est.data = d; $('[data-c4-data]').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; tempo(); if (cena) cena.arco(); }
const marcaDia = (b) => $$('[data-dia]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));

// Chão: a implantação do book, recortada no contorno do terreno e da Avenida Chile.
const CORTE = [90, 30, 680, 620]; // x, y, largura e altura na página do book
function chao(img) {
  const k = 2, c = document.createElement('canvas'); c.width = CORTE[2] * k; c.height = CORTE[3] * k;
  const g = c.getContext('2d'), q = (x, y) => [(x - CORTE[0]) * k, (y - CORTE[1]) * k];
    g.save(); g.beginPath(); [[186, 67], [476, 69], [748, 626], [186, 626]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](...q(x, y))); g.closePath(); g.clip();
  g.drawImage(img, CORTE[0], CORTE[1], CORTE[2], CORTE[3], 0, 0, c.width, c.height); g.restore();
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) if (p[i + 2] > 150 && p[i + 2] > p[i] * 2.2 && p[i + 2] > p[i + 1] * 2.2) { p[i] = 0xa5; p[i + 1] = 0xc5; p[i + 2] = 0x7c; }
  g.putImageData(d, 0, 0); return c;
}

// ── 3D ────────────────────────────────────────────────────────────────────
let cena = null;
function montar() {
  const R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, leve ? 1.75 : 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false;
  R.domElement.setAttribute('aria-hidden', 'true'); palco.prepend(R.domElement);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 1, 2500), P = new T.Group(); P.rotation.y = TH; sc.add(P);
  sc.fog = new T.Fog(0xcfe4f2, 520, 1300);
  const lam = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
  const solL = new T.DirectionalLight(0xfff1d6, 3); solL.castShadow = true; solL.shadow.mapSize.setScalar(leve ? 2048 : 4096);
  Object.assign(solL.shadow.camera, { left: -175, right: 175, top: 175, bottom: -175, near: 50, far: 900 }); solL.shadow.bias = -0.0006; solL.shadow.normalBias = 0.25;
  const ceu = new T.HemisphereLight(0xdcecff, 0x8d9a70, 1.5); sc.add(solL, solL.target, ceu);
  const passo = ritmo(R, leve ? 1.75 : 2), corCeu = ceu3d(T, sc);
  let sujo = 3, mov = -1e9, mexia = false, sombra = true, tSombra = -1e9; const marco = new T.Vector3(), pedir = () => { sujo = Math.max(sujo, 2); }; // a sombra só é refeita quando o sol ou os prédios mudam

  // chão
  const W = CORTE[2] * ESC, H = CORTE[3] * ESC, [cx, cz] = px(CORTE[0] + CORTE[2] / 2, CORTE[1] + CORTE[3] / 2);
  const campo = new T.Mesh(new T.PlaneGeometry(2600, 2600), lam(0xb4cc8c)); campo.rotation.x = -Math.PI / 2; campo.position.y = -0.25; campo.receiveShadow = true; sc.add(campo);
  const velho = [], guarda = (f) => { const n = P.children.length; f(); velho.push(...P.children.slice(n)); }; // desenho usado só até o entorno real carregar
  // ruas e lotes do entorno, desenhados na planta (x, y da implantação)
  const faixa = (x0, y0, x1, y1, c, h) => { const [a, b] = px(x0, y0), [e, d] = px(x1, y1), m = new T.Mesh(new T.PlaneGeometry(e - a, d - b), lam(c)); m.rotation.x = -Math.PI / 2; m.position.set((a + e) / 2, h, (b + d) / 2); m.receiveShadow = true; P.add(m); };
  guarda(() => {
  faixa(86, -1400, 192, 2400, 0xdedbd2, -0.12); faixa(95, -1400, 183, 2400, 0x70757c, -0.1); faixa(133, -1400, 145, 2400, 0x93b56c, -0.08);
  faixa(186, -318, 1500, -268, 0xdedbd2, -0.12); faixa(186, -312, 1500, -274, 0x70757c, -0.1);
  faixa(700, 156, 1500, 196, 0xdedbd2, -0.12); faixa(700, 160, 1500, 192, 0x70757c, -0.1);
  faixa(780, -262, 1110, 150, 0xc9cfb6, -0.15); faixa(790, 204, 1120, 640, 0xc9cfb6, -0.15);
  });
  const chaoM = lam(0xffffff, { transparent: true, alphaTest: 0.5 }), piso = new T.Mesh(new T.PlaneGeometry(W, H), chaoM); piso.rotation.x = -Math.PI / 2; piso.position.set(cx, 0, cz); piso.receiveShadow = true; P.add(piso);
  const img = new Image(); img.onload = () => new T.TextureLoader().load(chao(img).toDataURL('image/png'), (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); chaoM.map = t; chaoM.needsUpdate = true; palco.classList.add('pronto'); pedir(); }); img.src = '/assets/img/pp-implantacao.webp';
  
  // prédios: cada apartamento é um volume clicável
  const HP = 2.8, HT = 4 * HP + 0.12, ZR = MEIO / 2 + UD / 2;
  const cx3 = (x0, x1, y0, y1, z0, z1) => new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const local = (f, b) => { const [c, r] = POS[ladoDe(b)][f]; return [(c - 0.5) * UW, r === 0 ? -ZR : ZR, r]; };
  const corpoG = cx3(-UW / 2 + 0.06, UW / 2 - 0.06, 0, HP - 0.06, -UD / 2, UD / 2);
  const vidroG = T.mergeGeometries([-1, 1].map((s) => cx3(s * UW * 0.22 - 0.85, s * UW * 0.22 + 0.85, 0.95, 2.15, UD / 2 - 0.02, UD / 2 + 0.09)));
  const molduraG = T.mergeGeometries([cx3(-UW / 2, UW / 2, -0.07, 0.07, UD / 2 - 0.02, UD / 2 + 0.12), ...[-1, 1].map((s) => cx3(s * UW * 0.22 - 0.97, s * UW * 0.22 + 0.97, 0.83, 0.95, UD / 2, UD / 2 + 0.22))]);
  const MAT = { corpo: lam(0xffffff), vidro: lam(0x3b4652, { emissive: 0x000000 }), moldura: lam(0x2e3338) };
  const N = BLOCOS.length * 16, malhas = Object.fromEntries([['corpo', corpoG], ['vidro', vidroG], ['moldura', molduraG]].map(([k, g]) => { const m = new T.InstancedMesh(g, MAT[k], N); m.castShadow = k === 'corpo'; m.receiveShadow = true; m.frustumCulled = false; P.add(m); return [k, m]; }));
  const ids = [], giro180 = new T.Matrix4().makeRotationY(Math.PI);
  for (const b of BLOCOS) for (let a = 1; a <= 4; a++) for (let f = 1; f <= 4; f++) {
    const [x, z, r] = local(f, b.n), m = new T.Matrix4().makeTranslation(b.c[0] + x, (a - 1) * HP + 0.12, b.c[1] + z); if (r === 0) m.multiply(giro180);
    const i = ids.length; ids.push({ bloco: b.n, andar: a, final: f }); for (const k in malhas) malhas[k].setMatrixAt(i, m);
  }
  // hall, escada, laje e caixa d'água
  const nucleo = [], laje = [], topo = [];
  for (const b of BLOCOS) {
    const [x, z] = b.c; nucleo.push(cx3(x - UW + 0.3, x + UW - 0.3, 0, HT, z - MEIO / 2 - 0.05, z + MEIO / 2 + 0.05));
    laje.push(cx3(x - UW - 0.15, x + UW + 0.15, HT, HT + 0.35, z - ZR - UD / 2 - 0.15, z + ZR + UD / 2 + 0.15));
    for (let a = 1; a < 4; a++) laje.push(cx3(x - UW - 0.05, x + UW + 0.05, a * HP + 0.07, a * HP + 0.17, z - ZR - UD / 2 - 0.05, z + ZR + UD / 2 + 0.05));
    const lx = b.lado === 'esq' ? x + UW - 1.6 : b.lado === 'dir' ? x - UW + 1.6 : x; topo.push(cx3(lx - 1.7, lx + 1.7, HT + 0.35, HT + 2.6, z - 1.7, z + 1.7));
  }
  const poe = (g, c, o = {}) => { const m = new T.Mesh(g, lam(c, o)); m.castShadow = m.receiveShadow = true; P.add(m); return m; };
  poe(T.mergeGeometries(nucleo), 0xc2c3ce); poe(T.mergeGeometries(laje), 0xa3a5b1); poe(T.mergeGeometries(topo), 0xb5b7c2);

  // entorno: muro, guarita, espaço gourmet, playground e árvores
  const LIM = [[186, 67], [476, 69], [748, 626], [186, 626], [186, 67]].map(([x, y]) => px(x, y)), muro = [], pil = [];
  for (let i = 0; i < LIM.length - 1; i++) { const [a, b] = [LIM[i], LIM[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), r = -Math.atan2(dz, dx); muro.push(new T.BoxGeometry(L, 2.2, 0.18).rotateY(r).translate((a[0] + b[0]) / 2, 1.1, (a[1] + b[1]) / 2)); const n = Math.max(1, Math.round(L / 6)); for (let j = 0; j <= n; j++) pil.push(new T.BoxGeometry(0.4, 2.45, 0.4).translate(a[0] + (dx * j) / n, 1.22, a[1] + (dz * j) / n)); }
  poe(T.mergeGeometries(muro), 0xf0ece2); poe(T.mergeGeometries(pil), 0x5a4a8a);
  const [gx, gz] = px(258, 214);
  poe(T.mergeGeometries([cx3(gx - 4.2, gx + 4.2, 3.2, 3.6, gz - 3.4, gz + 3.4)]), 0x4b3d8f); poe(cx3(gx - 2.6, gx + 2.6, 0, 3.2, gz - 2.2, gz + 2.2), 0xffffff); poe(cx3(gx - 2.66, gx + 2.66, 1.1, 2.3, gz - 1.6, gz + 1.6), 0x46647c);
  const [ox, oz] = px(437, 98); poe(T.mergeGeometries([cx3(ox - 9, ox + 9, 3.2, 3.6, oz - 7, oz + 7), ...[-8, 8].flatMap((x) => [-6, 6].map((z) => cx3(ox + x - 0.25, ox + x + 0.25, 0, 3.2, oz + z - 0.25, oz + z + 0.25)))]), 0x5a4a8a);
  poe(cx3(ox - 4, ox + 4, 0, 3.2, oz - 6.6, oz - 2), 0xfaf8f2);
  const [vx, vz] = px(282, 47 + 30); poe(cx3(vx - 1.2, vx + 1.2, 0, 5, vz + 10, vz + 12), 0xe9edf2);
  { const [a, b] = px(450, 154); poe(T.mergeGeometries([new T.BoxGeometry(1.6, 0.2, 1.6).translate(a, 1.6, b), new T.ConeGeometry(1.4, 1.1, 4).rotateY(Math.PI / 4).translate(a, 3.5, b)]), 0xf45d1c); poe(new T.BoxGeometry(0.8, 0.12, 3.2).rotateX(0.5).translate(a, 0.85, b + 2.1), 0xf4b82e); }
  let sem = 11; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const LIVRE = [[246, 77, 302, 165], [316, 74, 374, 172], [420, 70, 492, 132], [252, 180, 288, 228], [186, 186, 260, 240]];
  const ARV = [];
  for (let i = 0; ARV.length < (leve ? 70 : 110) && i < 4000; i++) { const x = 190 + rnd() * 300, y = 72 + rnd() * 120; if (y < 70 + (x - 476) * 2.03 && x > 476) continue; if (LIVRE.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)) continue; ARV.push([...px(x, y), 0.7 + rnd() * 0.5]); }
  const tron = new T.InstancedMesh(new T.CylinderGeometry(0.22, 0.34, 1, 5).translate(0, 0.5, 0), lam(0x7a6148), ARV.length), copa = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), lam(0xffffff), ARV.length);
  const verdes = [0x4d7a35, 0x5c8c3e, 0x3f6b30, 0x6b9a48].map((c) => new T.Color(c)), m4 = new T.Matrix4(), q0 = new T.Quaternion();
  ARV.forEach(([x, z, s], i) => { tron.setMatrixAt(i, m4.compose(new T.Vector3(x, 0, z), q0, new T.Vector3(s, 2.6 * s, s))); copa.setMatrixAt(i, m4.compose(new T.Vector3(x, 4.2 * s, z), q0, new T.Vector3(2.5 * s, 2.4 * s, 2.5 * s))); copa.setColorAt(i, verdes[i % 4]); });
  for (const m of [tron, copa]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.add(m); }

  // vizinhos: os dois condomínios ao lado (volumes simples, sem detalhe) e o bairro do outro lado da Avenida Chile
  const viz = (x0, y0, x1, y1, nx, ny) => { const g = [], t = [], mu = [], [a, b] = px(x0, y0), [e, d] = px(x1, y1), w = (e - a) / nx, l = (d - b) / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = a + w * (i + 0.5), z = b + l * (j + 0.5), bw = Math.min(w * 0.62, 34), bl = Math.min(l * 0.42, 13); g.push(cx3(x - bw / 2, x + bw / 2, 0, 12, z - bl / 2, z + bl / 2)); t.push(cx3(x - bw / 2 - 0.15, x + bw / 2 + 0.15, 12, 12.4, z - bl / 2 - 0.15, z + bl / 2 + 0.15)); }
    for (const [p, q] of [[[a, b], [e, b]], [[e, b], [e, d]], [[e, d], [a, d]], [[a, d], [a, b]]]) mu.push(cx3(Math.min(p[0], q[0]) - 0.1, Math.max(p[0], q[0]) + 0.1, 0, 2.2, Math.min(p[1], q[1]) - 0.1, Math.max(p[1], q[1]) + 0.1));
    poe(T.mergeGeometries(g), 0xe2dfd8); poe(T.mergeGeometries(t), 0xc2beb5); poe(T.mergeGeometries(mu), 0xd6d2c8); };
  guarda(() => { viz(790, -252, 1100, 140, 2, 5); viz(800, 214, 1110, 630, 2, 5); });
  const RUA = []; for (let y = -1300; y < 2300; y += 34) RUA.push([...px(139, y), 0.75 + rnd() * 0.25]); for (let x = 220; x < 1480; x += 40) RUA.push([...px(x, -322), 0.7 + rnd() * 0.25], [...px(x, -264), 0.7 + rnd() * 0.25]);
  const tr2 = new T.InstancedMesh(tron.geometry, tron.material, RUA.length), cp2 = new T.InstancedMesh(copa.geometry, copa.material, RUA.length);
  RUA.forEach(([x, z, s], i) => { tr2.setMatrixAt(i, m4.compose(new T.Vector3(x, 0, z), q0, new T.Vector3(s, 2.6 * s, s))); cp2.setMatrixAt(i, m4.compose(new T.Vector3(x, 4.2 * s, z), q0, new T.Vector3(2.5 * s, 2.4 * s, 2.5 * s))); cp2.setColorAt(i, verdes[(i * 7) % 4]); });
  for (const m of [tr2, cp2]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.add(m); }
  const CAS = []; for (let x = 70; x > -720; x -= 15) for (let y = -320; y < 1000; y += 21) if ((70 - x) % 120 > 14 && (y + 320) % 168 > 12 && rnd() < 0.82) CAS.push([...px(x + rnd() * 3, y + rnd() * 3), 0.85 + rnd() * 0.3]);
  const casa = new T.InstancedMesh(new T.BoxGeometry(5.4, 3, 4.4).translate(0, 1.5, 0), lam(0xf1ece1), CAS.length), telha = new T.InstancedMesh(new T.ConeGeometry(3.9, 1.5, 4).rotateY(Math.PI / 4).translate(0, 3.75, 0), lam(0xffffff), CAS.length), tons = [0xb86a45, 0xa65a3a, 0xc98461, 0x9c8f82].map((c) => new T.Color(c));
  CAS.forEach(([x, z, e], i) => { m4.compose(new T.Vector3(x, 0, z), q0, new T.Vector3(e, e, e)); casa.setMatrixAt(i, m4); telha.setMatrixAt(i, m4); telha.setColorAt(i, tons[i % 4]); }); for (const m of [casa, telha]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.add(m); }

  // entorno real, do voo de drone: troca ruas, vizinhos e casas desenhados
  entorno(T, sc, R, 'primavera', leve).then((longe) => { vizinhosPP(T, sc, longe); for (const m of [...velho, tr2, cp2, casa, telha]) m.visible = false; campo.position.y = -14; campo.material.color.set(0x6f8a45); longeMax = 470; nevoa(); sombra = true; pedir(); })
    .catch((e) => console.warn('Entorno real não carregou; segue o desenhado', e));

  // sol e caminho do dia
  const RA = 235, bola = new T.Mesh(new T.SphereGeometry(6, 24, 16), new T.MeshBasicMaterial({ color: 0xffc531, fog: false })); sc.add(bola);
  const linha = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xff9d1e, fog: false })); sc.add(linha);
  const noCeu = (s, r = RA) => new T.Vector3(s.e * r, s.u * r, -s.n * r);

  // rótulos em HTML, presos aos pontos 3D
  const cam2 = $('[data-c4-rotulos]'), rot = [], rotulo = (txt, v, cls, clique) => { const e = document.createElement(clique ? 'button' : 'span'); e.className = 'c4-rot ' + cls; e.textContent = txt; if (clique) { e.type = 'button'; e.tabIndex = -1; e.onclick = clique; } cam2.append(e); const o = { e, v }; rot.push(o); return o; };
  const mundo = (x, y, z) => new T.Vector3(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), TH);
  for (const b of BLOCOS) { const o = rotulo(String(b.n), mundo(b.c[0], HT + 5, b.c[1]), 'num', () => escolher({ bloco: b.n, final: null })); o.e.setAttribute('aria-label', `Bloco ${b.n}`); o.bloco = b.n; }
  rotulo(leve ? 'Leste' : 'Leste, sol nasce', new T.Vector3(RA + 12, 0, 0), 'ponto'); rotulo(leve ? 'Oeste' : 'Oeste, sol se põe', new T.Vector3(-RA - 12, 0, 0), 'ponto'); rotulo('Norte', new T.Vector3(0, 0, -RA + 4), 'ponto'); rotulo('Sul', new T.Vector3(0, 0, RA - 8), 'ponto');
  for (const [t, x, y, h] of [['Guarita', 258, 214, 7], ['Quadra', 273, 112, 3], ['Piscinas', 345, 128, 3], ['Área gourmet', 437, 98, 6], ['Playground', 450, 154, 5], ['Espaço pet', 511, 211, 3], ['Avenida Chile', 139, 420, 2]]) rotulo(t, mundo(...((p) => [p[0], h, p[1]])(px(x, y))), 'lugar');
  const alvoR = rotulo('', new T.Vector3(), 'alvo'); alvoR.e.hidden = true;

  // câmera
  const ctl = new T.OrbitControls(cam, R.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: 0.09, minDistance: 6, maxDistance: 620, maxPolarAngle: 1.52, enableZoom: false, screenSpacePanning: false }); ctl.addEventListener('change', () => { if (cam.position.distanceTo(marco) > cam.position.distanceTo(ctl.target) * (mexia ? 0.002 : 0.01)) { mov = performance.now(); marco.copy(cam.position); } ctl.maxPolarAngle = 1.52 - 0.3 * Math.max(0, Math.min(1, (cam.position.distanceTo(ctl.target) - 70) / 130)); pedir(); }); // de longe, a câmera não desce até o chão
  R.domElement.addEventListener('pointerdown', () => { ctl.enableZoom = true; voo = null; palco.classList.add('usou'); }); R.domElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !document.fullscreenElement) ctl.enableZoom = false; });
  let voo = null; const suave = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const voar = (pos, alvo, ms = 1300) => { if (calmo) { cam.position.copy(pos); ctl.target.copy(alvo); ctl.update(); pedir(); return; } voo = { p0: cam.position.clone(), a0: ctl.target.clone(), p1: pos, a1: alvo, t0: performance.now(), ms }; };
  const aspecto = () => Math.max(1, 1.2 / cam.aspect);
  let longeMax = 620; const nevoa = () => { const a = aspecto(); ctl.maxDistance = longeMax * a; if (longeMax < 620) { sc.fog.near = 430 * a; sc.fog.far = 1000 * a; } };
  const [mx, mz] = px(470, 345);
  const VISTAS = {
    aerea: () => [mundo(mx + 60, 205 * aspecto(), mz + 250 * aspecto()), mundo(mx, 0, mz + 8)],
    planta: () => [mundo(mx, 330 * aspecto(), mz + 1), mundo(mx, 0, mz)],
    entrada: () => [mundo(gx - 30, 14, gz + 6), mundo(gx + 24, 4, gz + 2)],
    praca: () => { const [a, b] = px(370, 250), [c, d] = px(370, 125); return [mundo(a, 30, b), mundo(c, 2, d)]; },
  };
  const PE = { tarde: [0, -1], manha: [0, 1] }; // direção no eixo da planta
  const ponto = (b, f, a) => { const B = BLOCOS.find((x) => x.n === b), [x, z, r] = local(f, b); return mundo(B.c[0] + x, (a - 1) * HP + 1.65, B.c[1] + z + (r === 0 ? -1 : 1) * (UD / 2 - 1.1)); };

  const api = {
    pintar() {
      const c = new T.Color(), neutro = new T.Color(0xb8bac5), branco = new T.Color(0xfbfaf6), parede = new T.Color(0xcbccd6), sel = new T.Color(0x0b428a), cinza = new T.Color(0x6f757f), selInd = new T.Color(0x23272e), disp = est.modo === 'disp', verde = new T.Color(0x2f9e62);
      ids.forEach((u, i) => {
        const k = face(u.bloco, u.final), casa = est.filtro === 'todos' || est.filtro === k, esc = u.bloco === est.bloco && u.andar === est.andar && u.final === est.final, ind = fora(u.bloco, u.andar, u.final);
        c.set(FACES[k].cor);
        malhas.corpo.setColorAt(i, esc ? (ind ? selInd : sel) : disp ? (ind ? cinza : verde) : !casa ? neutro : est.cores ? c.clone().lerp(branco, 0.18) : parede);
      });
      malhas.corpo.instanceColor.needsUpdate = true;
      rot.forEach((o) => o.bloco && o.e.classList.toggle('ativo', o.bloco === est.bloco));
      alvoR.e.hidden = !est.final; if (est.final) { alvoR.v.copy(ponto(est.bloco, est.final, est.andar)); const i = fora(est.bloco, est.andar, est.final); alvoR.e.textContent = `Apto ${apto(est.andar, est.final)}${i ? ' · Indisponível' : ''}`; alvoR.e.classList.toggle('ind', i); }
      pedir();
    },
    marcar(lista) { for (const [b, u] of lista) { const a = Math.floor(u / 100), f = u % 100, [dx, dz] = PE[face(b, f)]; const o = rotulo(String(u), ponto(b, f, a).add(mundo(dx * 2, 0, dz * 2)), 'livre', () => escolher({ bloco: b, andar: a, final: f })); o.n = mundo(dx, 0, dz); o.e.setAttribute('aria-label', `Bloco ${b}, apartamento ${u}, disponível`); } },
    irBloco() {
      const B = BLOCOS.find((x) => x.n === est.bloco), k = est.final ? face(est.bloco, est.final) : est.filtro !== 'todos' ? est.filtro : 'manha';
      const [dx, dz] = PE[k], d = 52 * aspecto(); voar(mundo(B.c[0] + dx * d + dz * 22, 32 * aspecto(), B.c[1] + dz * d - dx * 22), mundo(B.c[0], 5, B.c[1]));
    },
    janela() {
      const k = face(est.bloco, est.final), [dx, dz] = PE[k], p = ponto(est.bloco, est.final, est.andar), n = mundo(dx, 0, dz);
      voar(p.clone().addScaledVector(n, 1.6).setY(p.y + 0.5), p.clone().addScaledVector(n, 16).setY(p.y - 0.4), 1600);
    },
    vista(v) { voar(...VISTAS[v]()); },
    zoom(f) { const d = cam.position.clone().sub(ctl.target).multiplyScalar(f); if (d.length() > 8 && d.length() < longeMax * aspecto()) voar(ctl.target.clone().add(d), ctl.target.clone(), 300); },
    luz(s) {
      const al = s.alt, dia = Math.max(0, Math.min(1, (al + 1) / 12)), v = noCeu(s); solL.position.copy(v).normalize().multiplyScalar(420); solL.intensity = 3.1 * dia; solL.castShadow = dia > 0.02;
      solL.color.set(0xff9a4d).lerp(new T.Color(0xfff3de), Math.min(1, Math.max(0, al / 25))); const n = Math.max(0, Math.min(1, (al + 8) / 16)); ceu.intensity = 0.45 + 1.15 * n;
      const fundo = new T.Color(0x13233f).lerp(new T.Color(0xf6c9a0), Math.max(0, Math.min(1, (al + 8) / 9))).lerp(new T.Color(0xcfe4f2), Math.max(0, Math.min(1, al / 18))); sc.background = fundo; sc.fog.color.copy(fundo); corCeu.copy(fundo); sombra = true;
      MAT.vidro.emissive.set(0xffc46b).multiplyScalar(Math.max(0, Math.min(0.9, (5 - al) / 9))); bola.position.copy(v); bola.visible = al > -2; palco.classList.toggle('noite', al < -2); pedir();
    },
    arco() { const p = []; for (let h = 4; h <= 20; h += 0.1) { const s = sol(est.data, h); if (s.alt > -0.5) p.push(noCeu(s)); } linha.geometry.dispose(); linha.geometry = new T.BufferGeometry().setFromPoints(p); pedir(); },
    pedir,
  };

  // toque e clique nos apartamentos
  const ray = new T.Raycaster(), pt = new T.Vector2(); let ini = null; const dica = $('[data-c4-mini]');
  const achar = (e) => { const r = R.domElement.getBoundingClientRect(); pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(pt, cam); const h = ray.intersectObject(malhas.corpo, false)[0]; return h ? ids[h.instanceId] : null; };
  R.domElement.addEventListener('pointerdown', (e) => { ini = [e.clientX, e.clientY]; });
  R.domElement.addEventListener('pointerup', (e) => { if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 6) return; const u = achar(e); if (u) { escolher(u, u.bloco !== est.bloco); } });
  let ult = 0; R.domElement.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons || performance.now() - ult < 40) return; ult = performance.now(); const u = achar(e); R.domElement.style.cursor = u ? 'pointer' : 'grab'; dica.hidden = !u; if (u) { const r = palco.getBoundingClientRect(), k = face(u.bloco, u.final); dica.textContent = `Bloco ${u.bloco} · Apto ${apto(u.andar, u.final)} · ${fora(u.bloco, u.andar, u.final) ? 'Indisponível' : FACES[k].nome}`; dica.style.transform = `translate(${Math.min(e.clientX - r.left + 14, r.width - 230)}px, ${e.clientY - r.top + 14}px)`; } });
  R.domElement.addEventListener('pointerleave', () => { dica.hidden = true; });

  const tam = () => { const w = palco.clientWidth, h = palco.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); nevoa(); pedir(); };
  new ResizeObserver(tam).observe(palco); tam();
  const v3 = new T.Vector3(), v4 = new T.Vector3(), agulha = $('[data-c4-agulha]');
  function rotulos() {
    const w = palco.clientWidth, h = palco.clientHeight, dist = cam.position.distanceTo(ctl.target);
    for (const o of rot) { if (o.e.hidden) continue; v3.copy(o.v).project(cam); const lugar = o.e.classList.contains('lugar') || o.e.classList.contains('livre'), num = o.e.classList.contains('num'), pto = o.e.classList.contains('ponto'); if (pto && w > 700 && Math.abs(v3.x) < 1.3 && Math.abs(v3.y) < 1.2) { const mx2 = 1 - 140 / w, my = 1 - 34 / h; v3.x = Math.max(-mx2, Math.min(mx2, v3.x)); v3.y = Math.max(-my, Math.min(my, v3.y)); } const vis = (!o.n || v4.copy(cam.position).sub(o.v).dot(o.n) > 0) && v3.z < 1 && Math.abs(v3.x) < 1.02 && Math.abs(v3.y) < 1.02 && (!lugar || dist < 150) && !(num && dist < 20) && !(pto && dist > 25 && dist < 190); o.e.style.visibility = vis ? 'visible' : 'hidden'; if (vis) o.e.style.transform = `translate(-50%,-50%) translate(${((v3.x + 1) / 2) * w}px,${((1 - v3.y) / 2) * h}px)`; }
    agulha.style.transform = `rotate(${ctl.getAzimuthalAngle()}rad)`;
  }
  let visivel = true, antes = 0; new IntersectionObserver(([e]) => { visivel = e.isIntersecting; pedir(); }).observe(palco);
  (function quadro(ts) {
    requestAnimationFrame(quadro); if (!visivel) { antes = ts; return; }
    const dt = Math.min(0.1, (ts - antes) / 1000); antes = ts;
    if (est.tocando) { const [a, b] = nascePoe(est.data); est.h += dt * 1.15; if (est.h * 60 > b + 25) est.h = (a - 25) / 60; tempo(); }
    if (voo) { const t = Math.min(1, (performance.now() - voo.t0) / voo.ms), k = suave(t); cam.position.lerpVectors(voo.p0, voo.p1, k); ctl.target.lerpVectors(voo.a0, voo.a1, k); if (t === 1) voo = null; pedir(); }
    ctl.update(); const mexe = ts - mov < 180 || !!voo || est.tocando; if (mexe !== mexia) { mexia = mexe; pedir(); }
    if (sombra && ts - tSombra > 90) { sombra = false; tSombra = ts; R.shadowMap.needsUpdate = true; pedir(); }
    if (sujo > 0) { sujo--; passo(ts, mexe); bola.scale.setScalar(Math.min(1.3, cam.position.distanceTo(bola.position) / 330)); R.render(sc, cam); rotulos(); }
  })(0);
  const [p, a] = VISTAS.aerea(); cam.position.copy(p); ctl.target.copy(a); ctl.update();
  if (!calmo) { cam.position.copy(p.clone().sub(a).multiplyScalar(1.35).applyAxisAngle(new T.Vector3(0, 1, 0), -0.7).add(a)); voar(p, a, 2400); }
  return api;
}

// ── Ligações ──────────────────────────────────────────────────────────────
raiz.addEventListener('click', async (e) => {
  const b = e.target.closest('button, a'); if (!b) return; const d = b.dataset;
  if (d.filtro) { est.filtro = est.filtro === d.filtro ? 'todos' : d.filtro; if (est.final && est.filtro !== 'todos' && face(est.bloco, est.final) !== est.filtro) est.final = null; painel(); endereco(); cena?.pintar(); }
  else if (d.bloco) escolher({ bloco: +d.bloco, final: null });
  else if (d.andar) escolher({ andar: +d.andar, final: est.final }, !!est.final);
  else if (d.final) { escolher({ final: +d.final }); if (leve) $('[data-c4-ficha]').scrollIntoView({ block: 'nearest', behavior: calmo ? 'auto' : 'smooth' }); }
  else if (d.ir) { const [bl, a, f] = d.ir.split('-').map(Number); escolher({ bloco: bl, andar: a, final: f }); }
  else if (d.modo) { modo(d.modo); }
  else if (d.vista) { cena?.vista(d.vista); }
  else if (d.zoom) cena?.zoom(+d.zoom);
  else if ('c4Janela' in d) { cena?.janela(); if (leve) palco.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' }); }
  else if ('c4Voltar' in d) { escolher({ bloco: null, final: null }); cena?.vista('aerea'); }
  else if ('c4Tocar' in d) { est.tocando = !est.tocando; b.setAttribute('aria-pressed', String(est.tocando)); b.textContent = est.tocando ? 'Pausar' : 'Passar o dia'; cena?.pedir(); }
  else if (d.dia) { const [m, x] = d.dia.split('-'); marcaDia(b); dia(d.dia === 'hoje' ? new Date() : new Date(new Date().getFullYear(), +m - 1, +x)); }
  else if ('c4Cheia' in d) { const v = $('[data-c4-visor]'); if (document.fullscreenElement) document.exitFullscreen(); else if (v.requestFullscreen) v.requestFullscreen().catch(() => v.classList.toggle('cheia')); else v.classList.toggle('cheia'); }
  else if ('c4Copiar' in d) { try { await navigator.clipboard.writeText(linkApto()); b.textContent = 'Link copiado'; } catch { b.textContent = linkApto(); } }
});
$('[data-c4-range]').addEventListener('input', (e) => { est.h = +e.target.value; if (est.tocando) $('[data-c4-tocar]').click(); tempo(); });
$('[data-c4-data]').addEventListener('change', (e) => { if (!e.target.value) return; const [a, m, d] = e.target.value.split('-').map(Number); marcaDia(null); dia(new Date(a, m - 1, d)); });
$('[data-c4-cores]').addEventListener('change', (e) => { est.cores = e.target.checked; cena?.pintar(); });
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-apto]'); if (!b) return; const [bl, n] = b.dataset.apto.split('-').map(Number);
  escolher({ bloco: bl, andar: Math.floor(n / 100), final: n % 100 }); if (leve || b.closest('[data-c4-mapa]')) raiz.scrollIntoView({ block: 'start', behavior: calmo ? 'auto' : 'smooth' });
});
function doEndereco() {
  const m = location.hash.match(/^#bloco-(\d+)(?:-apto-([1-4])0([1-4]))?$/); if (!m || +m[1] < 1 || +m[1] > BLOCOS.length) return false;
  escolher({ bloco: +m[1], andar: m[2] ? +m[2] : 1, final: m[3] ? +m[3] : null }); return true;
}
addEventListener('hashchange', () => { if (doEndereco()) raiz.scrollIntoView({ block: 'start', behavior: calmo ? 'auto' : 'smooth' }); });
try { cena = montar(); } catch (erro) { console.warn('Maquete 3D indisponível neste aparelho', erro); palco.classList.add('sem3d'); }
if (cena) cena.pintar(); painel(); dia(new Date()); doEndereco(); buscarSituacao();

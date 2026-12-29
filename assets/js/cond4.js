// Maquete interativa do Condomínio 4: prédios, sol e escolha de apartamento.
import * as T from './vendor/three-vitrya.js';
import { entorno, ritmo, ceu3d } from './entorno3d.js?v=3';
import { avenida3d } from './avenida3d.js?v=3';
import { BLOCOS, FACES, GIRO, face, apto, modulo, sol, bateSol, horarios, nascePoe, hora } from './cond4-dados.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = $('[data-c4]'), palco = $('[data-c4-palco]'), TH = GIRO * Math.PI / 180;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, leve = matchMedia('(max-width: 900px)').matches;
const est = { filtro: 'todos', bloco: null, andar: 1, final: null, data: new Date(), h: 8.5, cores: false, modo: 'sol', tocando: false };

// Espelho do mapa de disponibilidade. Sem o arquivo, a página não afirma nada sobre disponibilidade.
let situ = null;
const fora = (b, a, f) => !!situ?.indisponiveis[b]?.includes(String(apto(a, f)));
const conferido = () => { const d = new Date(situ.atualizado), o = { timeZone: 'America/Cuiaba' }; return `${d.toLocaleDateString('pt-BR', o)} às ${d.toLocaleTimeString('pt-BR', { ...o, hour: '2-digit', minute: '2-digit' })}`; };
const livres = (teste) => { let n = 0; for (const b of BLOCOS) for (let a = 1; a < 5; a++) for (let f = 1; f < 9; f++) if (teste(b.n, f, a) && !fora(b.n, a, f)) n++; return n; };
const parecidos = () => { const k = face(est.bloco, est.final), l = []; for (const b of BLOCOS) for (let f = 1; f < 9; f++) if (face(b.n, f) === k && !fora(b.n, est.andar, f)) l.push({ b: b.n, f, p: (b.n === est.bloco ? 0 : 10) + Math.abs(f - est.final) }); return l.sort((x, y) => x.p - y.p).slice(0, 3); };
async function buscarSituacao() {
  try {
    const x = await fetch(`/assets/cond4-situacao.json?v=${Date.now()}`, { cache: 'no-store' }); if (!x.ok) return; const j = await x.json(); if (!j.indisponiveis || !j.atualizado) return; situ = j;
    const n = livres(() => true); $('[data-c4-situacao]').hidden = false; $('[data-c4-livres]').textContent = `${n} de 448 disponíveis`; $('[data-c4-quando]').textContent = `Conferido em ${conferido()}`;
    $$('[data-filtro]').forEach((b) => { $('small', b).textContent = `${livres((bl, f) => face(bl, f) === b.dataset.filtro)} disponíveis`; });
    const lista = BLOCOS.flatMap((b) => (situ.indisponiveis[b.n] || []).map((u) => [b.n, +u])).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    $('[data-c4-modos]').hidden = false;
    $('[data-c4-lista]').innerHTML = lista.map(([b, u]) => `<button type="button" data-apto="${b}-${u}" aria-label="Bloco ${b}, apartamento ${u}, indisponível">Bl. ${b} · ${u}</button>`).join('');
    $$('[data-bloco]').forEach((b) => { const q = situ.indisponiveis[b.dataset.bloco]?.length || 0; if (q) { b.insertAdjacentHTML('beforeend', `<i aria-hidden="true">${q}</i>`); b.setAttribute('aria-label', `Bloco ${b.dataset.bloco}, ${q} ${q > 1 ? 'indisponíveis' : 'indisponível'}`); } });
    $('[data-c4-mapa]').innerHTML = BLOCOS.map((b) => `<article><h3>Bloco ${b.n}<small>${livres((x) => x === b.n)} de 32 disponíveis</small></h3><div class="c4-grade">${[4, 3, 2, 1].flatMap((a) => [1, 2, 3, 4, 5, 6, 7, 8].map((f) => { const ind = fora(b.n, a, f), n = apto(a, f); return `<button type="button" data-apto="${b.n}-${n}"${ind ? ' class="ind"' : ''} aria-label="Bloco ${b.n}, apartamento ${n}, ${ind ? 'indisponível' : 'disponível'}">${n}</button>`; })).join('')}</div></article>`).join('');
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
  nascente: 'Recebe o sol da manhã e fica na sombra a tarde toda, o período mais quente do dia.',
  poente: 'Manhã na sombra. O sol entra depois do meio-dia e vai até o fim da tarde.',
  norte: 'No inverno tem sol o dia inteiro. No alto verão, o sol quase não entra.',
  sul: 'A face mais sombreada no inverno. No verão recebe sol, com ele bem alto no céu.',
};
const faixas = (k, m, d) => horarios(new Date(est.data.getFullYear(), m, d), FACES[k].az);

function planta() {
  const b = est.bloco, caixa = $('[data-c4-planta]');
  if (!b) { caixa.innerHTML = ''; return; }
  const cel = (f) => {
    const k = face(b, f), n = apto(est.andar, f), ind = fora(b, est.andar, f), apaga = est.filtro !== 'todos' && est.filtro !== k;
    return `<button type="button" class="c4-ap${apaga ? ' fora' : ''}${ind ? ' ind' : ''}" data-final="${f}" style="--c:${est.modo === 'disp' ? '#2f9e62' : FACES[k].cor}" aria-pressed="${est.final === f}" aria-label="Apartamento ${n}, ${FACES[k].nome}${ind ? ', indisponível' : ''}"><b>${n}</b><small>${ind ? 'Indisponível' : est.modo === 'disp' ? 'Disponível' : FACES[k].curto}</small></button>`;
  };
  const kf = face(b, 1), kt = face(b, 5);
  caixa.innerHTML = `<p class="c4-lado">Fundos: olha para o ${FACES[kt].olha}</p>
    <div class="c4-fila">${[8, 7].map(cel).join('')}<span class="c4-esc">Escada</span>${[6, 5].map(cel).join('')}</div>
    <div class="c4-corredor">Corredor</div>
    <div class="c4-fila">${[1, 2].map(cel).join('')}<span class="c4-esc ent">Entrada</span>${[3, 4].map(cel).join('')}</div>
    <p class="c4-lado">Frente: olha para o ${FACES[kf].olha}</p>`;
}
function ficha() {
  const cx = $('[data-c4-ficha]');
  if (!est.final) { cx.hidden = true; return; }
  const k = face(est.bloco, est.final), F = FACES[k], n = apto(est.andar, est.final);
  const area = n === 101 ? '53,24 m², planta acessível' : '48,95 m²', ind = fora(est.bloco, est.andar, est.final);
  cx.hidden = false; cx.style.setProperty('--c', F.cor);
  cx.innerHTML = `<p class="c4-selos"><span class="c4-sel">${F.nome}</span>${situ ? `<span class="c4-disp${ind ? ' ind' : ''}">${ind ? 'Indisponível' : 'Disponível'}</span>` : ''}</p><h3>Bloco ${est.bloco} · Apto ${n}</h3>
    <p class="c4-meta">${est.andar}º pavimento · Módulo ${modulo(est.bloco)}${area ? ' · ' + area : ''}</p><p>${TEXTO[k]}</p>
    <table><caption>Sol direto na fachada</caption><tbody>${ESTACOES.map(([nm, m, d]) => {
      const l = faixas(k, m, d);
      return `<tr><th scope="row">${nm}</th><td>${l.length ? l.map(([a, z]) => `${hora(a)} às ${hora(z)}`).join('<br>') : 'Sombra'}</td></tr>`; }).join('')}</tbody></table>
    <div class="c4-acoes"><button type="button" class="botao azul" data-c4-janela>Ver da janela</button>${ind ? `<div class="c4-parecidos"><p>Disponíveis com o mesmo sol e andar:</p>${parecidos().map((x) => `<button type="button" data-ir="${x.b}-${x.f}">Bloco ${x.b} · ${apto(est.andar, x.f)}</button>`).join('')}</div>` : '<a class="botao whats" data-c4-zap target="_blank" rel="noopener">Enviar no WhatsApp</a>'}<button type="button" class="c4-copiar" data-c4-copiar>Copiar link deste apartamento</button></div>`;
  const ver = faixas(k, 11, 21), inv = faixas(k, 5, 21), tx = (l) => (l.length ? l.map(([a, z]) => `${hora(a)} às ${hora(z)}`).join(' e ') : 'sombra');
  if (!ind) $('[data-c4-zap]').href = `https://wa.me/?text=${encodeURIComponent(`*Condomínio 4, Águas do Cerrado*\n${nomeApto()} (${est.andar}º pavimento)\n${F.nome}\n\n${TEXTO[k]}\nSol direto no verão: ${tx(ver)}\nSol direto no inverno: ${tx(inv)}\n${situ ? `Disponível na conferência de ${conferido()}\n` : ''}\nVeja na maquete: ${linkApto()}`)}`;
  if (!cena) $('[data-c4-janela]').hidden = true;
}
function painel() {
  $$('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === est.filtro)));
  $$('[data-bloco]').forEach((b) => {
    const n = +b.dataset.bloco; b.setAttribute('aria-pressed', String(n === est.bloco));
    b.classList.toggle('fora', est.filtro !== 'todos' && face(n, 1) !== est.filtro && face(n, 5) !== est.filtro);
  });
  $('[data-c4-bloco]').hidden = !est.bloco; $('[data-c4-dica]').hidden = !!est.bloco;
  if (est.bloco) { $('[data-c4-titulo]').textContent = `Bloco ${est.bloco}`; $('[data-c4-resto]').textContent = situ ? `${livres((b) => b === est.bloco)} de 32 disponíveis` : ''; }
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
  const luz = Object.keys(FACES).filter((k) => bateSol(s, FACES[k].az));
  $('[data-c4-frase]').textContent = s.alt <= 0 ? `Sol abaixo do horizonte. Nasce às ${hora(a)} e se põe às ${hora(b)}.`
    : `Sol ${s.alt > 75 ? 'quase a pino' : 'vindo do ' + DIRS[Math.round(s.az / 45) % 8]}. Recebem luz direta agora: ${luz.map((k) => FACES[k].curto.toLowerCase()).join(' e ')}.`;
  $$('[data-filtro]').forEach((x) => x.classList.toggle('luz', luz.includes(x.dataset.filtro)));
  const r = $('[data-c4-range]'), p = (v) => `${((v / 60 - r.min) / (r.max - r.min)) * 100}%`;
  r.style.background = `linear-gradient(90deg,#16294f ${p(a - 20)},#f2a25c ${p(a + 15)},#ffd978 ${p(a + 100)},#ffe9a8 50%,#ffd978 ${p(b - 100)},#ee7d47 ${p(b - 10)},#16294f ${p(b + 25)})`;
  if (cena) cena.luz(s);
}
function dia(d) { est.data = d; $('[data-c4-data]').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; tempo(); if (cena) cena.arco(); }
const marcaDia = (b) => $$('[data-dia]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));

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
  Object.assign(solL.shadow.camera, { left: -195, right: 195, top: 195, bottom: -195, near: 50, far: 900 }); solL.shadow.bias = -0.0006; solL.shadow.normalBias = 0.25;
  const ceu = new T.HemisphereLight(0xdcecff, 0x8d9a70, 1.5); sc.add(solL, solL.target, ceu);
  const passo = ritmo(R, leve ? 1.75 : 2), corCeu = ceu3d(T, sc);
  let sujo = 3, mov = -1e9, mexia = false, sombra = true, tSombra = -1e9; const marco = new T.Vector3(), pedir = () => { sujo = Math.max(sujo, 2); }; // a sombra só é refeita quando o sol ou os prédios mudam

  // chão
  const ET = 4.303, W = 1410 / ET, H = 1200 / ET, cx = (150 + 705 - 842) / ET, cz = (40 + 600 - 611) / ET;
  const campo = new T.Mesh(new T.PlaneGeometry(2600, 2600), lam(0xa5c57c)); campo.rotation.x = -Math.PI / 2; campo.position.y = -0.25; campo.receiveShadow = true; sc.add(campo);
  const chaoM = lam(0xffffff, { transparent: true, alphaTest: 0.5 }), chao = new T.Mesh(new T.PlaneGeometry(W, H), chaoM); chao.rotation.x = -Math.PI / 2; chao.position.set(cx, 0, cz); chao.receiveShadow = true; P.add(chao);
  new T.TextureLoader().load(`/assets/img/cond4-terreno${leve ? '-m' : ''}.webp`, (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); chaoM.map = t; chaoM.needsUpdate = true; palco.classList.add('pronto'); pedir(); });
  const av = new T.Mesh(new T.PlaneGeometry(900, 46 / ET), lam(0x8b9097)); av.rotation.x = -Math.PI / 2; av.position.set(cx + W / 2 + 450, -0.02, (1085 - 611) / ET); P.add(av);

  // prédios: cada apartamento é um volume clicável
  const HP = 2.78, LG = 11.87, MEIO = 25.55, FR = 7.175, FD = Math.round;
  const cx3 = (x0, x1, y0, y1, z0, z1) => new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const esp = (g) => { const k = g.clone(); k.rotateZ(0); k.translate(-LG / 2, 0, 0); k.scale(-1, 1, 1); k.translate(LG / 2, 0, 0); const ix = k.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; k.computeVertexNormals(); return k; };
  const GA = {
    quarto: cx3(0, 6.4, 0, HP, FR - 4.8, FR),
    sala: T.mergeGeometries([cx3(6.4, LG, 0, HP, 0.92, FR - 1.3), cx3(3.2, 6.4, 0, HP, 0.92, FR - 4.8)]),
    vidro: T.mergeGeometries([[1.0, 2.5, FR], [4.2, 5.6, FR], [7.1, 9.1, FR - 1.3], [10, 11.1, FR - 1.3]].map(([a, b, z]) => cx3(a, b, 1.0, 2.2, z - 0.1, z + 0.07))),
    moldura: T.mergeGeometries([...[[1.0, 2.5, FR], [4.2, 5.6, FR], [7.1, 9.1, FR - 1.3], [10, 11.1, FR - 1.3]].flatMap(([a, b, z]) => [cx3(a - 0.12, b + 0.12, 2.2, 2.32, z, z + 0.14), cx3(a - 0.12, b + 0.12, 0.88, 1.0, z, z + 0.2), cx3(a - 0.12, a, 1.0, 2.2, z, z + 0.14), cx3(b, b + 0.12, 1.0, 2.2, z, z + 0.14), cx3((a + b) / 2 - 0.04, (a + b) / 2 + 0.04, 1.0, 2.2, z, z + 0.1)]), cx3(0, 6.4, -0.06, 0.06, FR, FR + 0.06), cx3(6.4, LG, -0.06, 0.06, FR - 1.3, FR - 1.24)]),
  };
  const TIPOS = [GA, Object.fromEntries(Object.entries(GA).map(([k, g]) => [k, esp(g)]))];
  const MAT = { quarto: lam(0xffffff), sala: lam(0xffffff), vidro: lam(0x4d6f8c, { emissive: 0x000000 }), moldura: lam(0xf6f4ee) };
  const malhas = TIPOS.map((t) => Object.fromEntries(Object.entries(t).map(([k, g]) => {
    const m = new T.InstancedMesh(g, MAT[k], 224); m.castShadow = k === 'quarto' || k === 'sala'; m.receiveShadow = true; m.frustumCulled = false; P.add(m); return [k, m]; })));
  const ids = [[], []], giros = { baixo: 0, cima: Math.PI, esq: -Math.PI / 2, dir: Math.PI / 2 };
  const mBloco = (b) => new T.Matrix4().makeRotationY(giros[b.frente]).setPosition(b.c[0], 0, b.c[1]);
  const giro180 = new T.Matrix4().makeRotationY(Math.PI), DX = [-MEIO, -MEIO + LG, MEIO - 2 * LG, MEIO - LG];
  for (const b of BLOCOS) for (let a = 1; a <= 4; a++) for (let f = 1; f <= 8; f++) {
    const t = (f - 1) % 2, m = mBloco(b); if (f > 4) m.multiply(giro180);
    m.multiply(new T.Matrix4().makeTranslation(DX[(f - 1) % 4], (a - 1) * HP + 0.12, 0));
    const i = ids[t].length; ids[t].push({ bloco: b.n, andar: a, final: f, m }); for (const k in malhas[t]) malhas[t][k].setMatrixAt(i, m);
  }
  // núcleo, escada, cobertura e platibanda
  const HT = 4 * HP + 0.12, MS = 1.81;
  const nucleo = T.mergeGeometries([cx3(-19.1, 19.1, 0, HT, -0.95, 0.95), cx3(-MS, MS, 0, HT + 1.5, -FR + 0.8, 2.9), cx3(-26.2, 26.2, 0, 0.12, -FR - 0.7, FR + 0.7)]);
  const pl = []; const mureta = (x0, x1, z0, z1, h) => pl.push(cx3(x0, x1, HT, HT + h, z1 - 0.18, z1), cx3(x0, x1, HT, HT + h, z0, z0 + 0.18), cx3(x0, x0 + 0.18, HT, HT + h, z0, z1), cx3(x1 - 0.18, x1, HT, HT + h, z0, z1));
  for (const x of DX) for (const s of [1, -1]) { const A = x === DX[0] || x === DX[2], q0 = A ? x : x + LG - 6.4; mureta(q0, q0 + 6.4, s > 0 ? FR - 4.8 : -FR, s > 0 ? FR : -FR + 4.8, 1.25); const s0 = A ? x + 6.4 : x; mureta(s0, s0 + LG - 6.4, s > 0 ? 0.92 : -FR + 1.3, s > 0 ? FR - 1.3 : -0.92, 0.7); }
  const plat = T.mergeGeometries(pl), marquise = T.mergeGeometries([cx3(-MS - 0.3, MS + 0.3, 2.6, 2.85, 2.9, FR + 0.9), cx3(-MS - 0.1, -MS + 0.15, 0, 2.6, FR + 0.5, FR + 0.75), cx3(MS - 0.15, MS + 0.1, 0, 2.6, FR + 0.5, FR + 0.75)]);
  for (const [g, c] of [[nucleo, 0xe7e2d8], [plat, 0xf3f1ea], [marquise, 0x5f6a2c]]) { const m = new T.InstancedMesh(g, lam(c), 14); BLOCOS.forEach((b, i) => m.setMatrixAt(i, mBloco(b))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.add(m); }

  // entorno: muro, portaria, quiosques, espaços gourmet, playgrounds, caixa d'água, árvores e carros
  const px = (x, y) => [(x - 842) / ET, (y - 611) / ET], solta = [], poe = (g, c, o = {}) => { const m = new T.Mesh(g, lam(c, o)); m.castShadow = m.receiveShadow = true; P.add(m); return m; };
  const LIM = [[1186, 1048], [1447, 1048], [1447, 90], [1136, 90], [1085, 174], [948, 187], [926, 223], [781, 344], [663, 372], [578, 431], [476, 450], [349, 511], [271, 491], [245, 497], [214, 536], [214, 1165], [443, 1165], [661, 1035], [671, 1025], [705, 992], [763, 970], [820, 990], [850, 1033], [867, 1048], [1118, 1048]].map(([x, y]) => px(x, y));
  const muro = [], pil = [];
  for (let i = 0; i < LIM.length - 1; i++) { const [a, b] = [LIM[i], LIM[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), r = -Math.atan2(dz, dx); muro.push(new T.BoxGeometry(L, 2.2, 0.18).rotateY(r).translate((a[0] + b[0]) / 2, 1.1, (a[1] + b[1]) / 2)); const n = Math.max(1, FD(L / 6)); for (let j = 0; j <= n; j++) pil.push(new T.BoxGeometry(0.4, 2.45, 0.4).translate(a[0] + (dx * j) / n, 1.22, a[1] + (dz * j) / n)); }
  poe(T.mergeGeometries(muro), 0xf0ece2); poe(T.mergeGeometries(pil), 0x66702f);
  const [gx, gz] = px(1153, 1030);
  poe(T.mergeGeometries([cx3(gx - 8.6, gx + 8.6, 4.1, 4.9, gz - 3.4, gz + 3.4), ...[-8, 8].flatMap((x) => [-2.8, 2.8].map((z) => cx3(gx + x - 0.25, gx + x + 0.25, 0, 4.1, gz + z - 0.25, gz + z + 0.25)))]), 0x5f6a2c); poe(cx3(gx - 1.7, gx + 1.7, 0, 3, gz - 2.3, gz + 2.3), 0xffffff); poe(cx3(gx - 1.76, gx + 1.76, 1.1, 2.3, gz - 1.8, gz + 1.8), 0x46647c);
  const QUI = [[963, 219], [1422, 663], [736, 914], [658, 987], [238, 919]], GOU = [[[573, 478, 634, 524], [588, 451, 634, 478]], [[857, 978, 931, 1023], [888, 968, 931, 978]]], PLA = [[1043, 203], [1318, 673], [716, 803], [1032, 1018], [590, 1024], [345, 930], [481, 503]], PRA = [];
  const tq = [], pq = []; for (const [x, y] of QUI) { const [a, b] = px(x, y); tq.push(new T.ConeGeometry(4.6, 1.9, 4).rotateY(Math.PI / 4).translate(a, 3.75, b)); for (const i of [-2.5, 2.5]) for (const j of [-2.5, 2.5]) pq.push(new T.BoxGeometry(0.28, 2.8, 0.28).translate(a + i, 1.4, b + j)); pq.push(new T.BoxGeometry(2.4, 0.9, 1).translate(a, 0.45, b)); }
  poe(T.mergeGeometries(tq), 0xb5623a); poe(T.mergeGeometries(pq), 0xe9e1d2);
  const tg = [], cg = []; for (const g of GOU) for (const [x0, y0, x1, y1] of g) { const [a, b] = px(x0, y0), [c, d] = px(x1, y1); tg.push(cx3(a - 0.5, c + 0.5, 3.2, 3.6, b - 0.5, d + 0.5)); cg.push(cx3(a, c, 0, 3.2, b, d)); }
  poe(T.mergeGeometries(tg), 0x5f6a2c); poe(T.mergeGeometries(cg), 0xfaf8f2);
  const pa = [[], [], []]; for (const [x, y] of PLA) { const [a, b] = px(x, y); pa[0].push(new T.BoxGeometry(1.6, 0.2, 1.6).translate(a, 1.6, b), new T.ConeGeometry(1.4, 1.1, 4).rotateY(Math.PI / 4).translate(a, 3.5, b)); pa[1].push(new T.BoxGeometry(0.8, 0.12, 3.2).rotateX(0.5).translate(a, 0.85, b + 2.1)); for (const i of [-0.7, 0.7]) for (const j of [-0.7, 0.7]) pa[2].push(new T.BoxGeometry(0.14, 3, 0.14).translate(a + i, 1.5, b + j)); }
  pa.forEach((g, i) => poe(T.mergeGeometries(g), [0xf45d1c, 0xf4b82e, 0x0b428a][i]));
  { const [a, b] = px(555, 963); poe(new T.CylinderGeometry(3.4, 3.4, 13, 24).translate(a, 6.5, b), 0xe9edf2); }
  let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const ARV = [[1014, 229], [557, 512], [539, 564], [1226, 659], [1257, 667], [1370, 673], [291, 930], [404, 925], [435, 914], [545, 1015], [970, 1001], [1035, 987], [1075, 987], [740, 717], [731, 749], [725, 861], [655, 415], [625, 470], [520, 540], [600, 560], [1110, 180], [1125, 940], [1100, 955], [760, 760], [705, 720], [520, 960], [610, 960], [224, 900], [224, 985], [1440, 700], [1440, 590], [1205, 640], [1260, 636], [1370, 645], [280, 905], [430, 892], [340, 898], [265, 945], [450, 940], [300, 520], [400, 500], [700, 380], [840, 320], [870, 290], [690, 440], [1090, 340], [1200, 180], [1310, 178], [1400, 180], [1200, 1042], [1250, 1042], [1300, 1042], [1350, 1042], [1400, 1042], [880, 600], [885, 560]].map(([x, y]) => [...px(x, y), 0.7 + rnd() * 0.5]);
  const DENTRO = ARV.length; // daqui em diante é a mata desenhada, usada só até o entorno real carregar
  const borda = [[120, 520], [214, 520], [271, 478], [349, 498], [476, 437], [578, 418], [663, 359], [781, 331], [926, 208], [948, 172], [1085, 160], [1130, 80]];
  for (let i = 0, N = leve ? 420 : 900; i < N; i++) { const j = Math.floor(rnd() * (borda.length - 1)), t = rnd(), x = borda[j][0] + (borda[j + 1][0] - borda[j][0]) * t, y = borda[j][1] + (borda[j + 1][1] - borda[j][1]) * t, d = 12 + rnd() * rnd() * 420; ARV.push([...px(x - d * 0.55, y - d), 1 + rnd() * 0.8]); }
  const tron = new T.InstancedMesh(new T.CylinderGeometry(0.22, 0.34, 1, 5).translate(0, 0.5, 0), lam(0x7a6148), ARV.length), copa = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), lam(0xffffff), ARV.length);
  const verdes = [0x4d7a35, 0x5c8c3e, 0x3f6b30, 0x6b9a48].map((c) => new T.Color(c)), m4 = new T.Matrix4(), q0 = new T.Quaternion();
  ARV.forEach(([x, z, s], i) => { tron.setMatrixAt(i, m4.compose(new T.Vector3(x, 0, z), q0, new T.Vector3(s, 2.6 * s, s))); copa.setMatrixAt(i, m4.compose(new T.Vector3(x, 4.2 * s, z), q0, new T.Vector3(2.5 * s, 2.4 * s, 2.5 * s))); copa.setColorAt(i, verdes[i % 4]); });
  for (const m of [tron, copa]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.add(m); }
  const VAG = []; for (const [y, x0, n, v] of [[214, 1207, 8, 0], [265, 1207, 8, 0], [395, 1215, 8, 0], [395, 1332, 9, 0], [527, 1215, 8, 0], [527, 1332, 9, 0], [448, 1205, 9, 0], [472, 1205, 9, 0], [800, 1215, 8, 0], [800, 1332, 9, 0], [931, 1215, 8, 0], [931, 1332, 9, 0], [853, 1205, 9, 0], [877, 1205, 9, 0], [376, 911, 8, 0], [376, 1022, 9, 0], [507, 911, 8, 0], [507, 1022, 9, 0], [429, 1022, 9, 0], [453, 1022, 9, 0], [652, 245, 8, 0], [652, 357, 9, 0], [783, 245, 8, 0], [783, 357, 9, 0], [704, 357, 9, 0], [729, 357, 9, 0], [1056, 237, 7, 0], [1109, 232, 9, 0], [607, 511, 12, 0]]) for (let i = 0; i < n; i++) if (rnd() < 0.3) VAG.push([...px(x0 + i * 12.25, y), v]);
  const cc = new T.InstancedMesh(new T.BoxGeometry(1.75, 0.8, 4.1).translate(0, 0.5, 0), lam(0xffffff), VAG.length), cv = new T.InstancedMesh(new T.BoxGeometry(1.5, 0.6, 2.1).translate(0, 1.15, -0.1), lam(0x3b4a58), VAG.length), cores = [0xf4f4f2, 0xc9ced3, 0x2f3439, 0x9b1f24, 0x1d3f73, 0xf4f4f2].map((c) => new T.Color(c));
  VAG.forEach(([x, z], i) => { m4.makeTranslation(x, 0, z); cc.setMatrixAt(i, m4); cv.setMatrixAt(i, m4); cc.setColorAt(i, cores[FD(rnd() * 5)]); }); for (const m of [cc, cv]) { m.castShadow = true; m.frustumCulled = false; P.add(m); }

  // bairro em frente, do outro lado da avenida
  const CAS = []; for (let y = 1140; y < 1460; y += 33) for (let x = 690; x < 1960; x += 24) if (rnd() < 0.88 && (x - 690) % 168 > 12) CAS.push([...px(x + rnd() * 5, y + rnd() * 5), 0.85 + rnd() * 0.3]);
  const casa = new T.InstancedMesh(new T.BoxGeometry(4.4, 3, 5.4).translate(0, 1.5, 0), lam(0xf1ece1), CAS.length), telha = new T.InstancedMesh(new T.ConeGeometry(3.9, 1.5, 4).rotateY(Math.PI / 4).translate(0, 3.75, 0), lam(0xffffff), CAS.length), tons = [0xb86a45, 0xa65a3a, 0xc98461, 0x9c8f82].map((c) => new T.Color(c));
  CAS.forEach(([x, z, e], i) => { m4.compose(new T.Vector3(x, 0, z), q0, new T.Vector3(e, e, e)); casa.setMatrixAt(i, m4); telha.setMatrixAt(i, m4); telha.setColorAt(i, tons[i % 4]); }); for (const m of [casa, telha]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.add(m); }

  // entorno real, do voo de drone: troca a mata, a avenida e as casas desenhadas
  entorno(T, sc, R, 'cerrado', leve).then(() => {
    for (const m of [av, casa, telha]) m.visible = false; tron.count = copa.count = DENTRO; campo.position.y = -14; campo.material.color.set(0x66804a); longeMax = 470; avenida3d(T, P, leve); nevoa(); sombra = true; pedir();
  }).catch((e) => console.warn('Entorno real não carregou; segue o desenhado', e));

  // sol e caminho do dia
  const RA = 178, bola = new T.Mesh(new T.SphereGeometry(6, 24, 16), new T.MeshBasicMaterial({ color: 0xffc531, fog: false })); sc.add(bola);
  const linha = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xff9d1e, fog: false })); sc.add(linha);
  const noCeu = (s, r = RA) => new T.Vector3(s.e * r, s.u * r, -s.n * r);

  // rótulos em HTML, presos aos pontos 3D
  const cam2 = $('[data-c4-rotulos]'), rot = [], rotulo = (txt, v, cls, clique) => { const e = document.createElement(clique ? 'button' : 'span'); e.className = 'c4-rot ' + cls; e.textContent = txt; if (clique) { e.type = 'button'; e.tabIndex = -1; e.onclick = clique; } cam2.append(e); const o = { e, v }; rot.push(o); return o; };
  const mundo = (x, y, z) => new T.Vector3(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), TH);
  for (const b of BLOCOS) { const o = rotulo(String(b.n), mundo(b.c[0], HT + 5, b.c[1]), 'num', () => escolher({ bloco: b.n, final: null })); o.e.setAttribute('aria-label', `Bloco ${b.n}`); o.bloco = b.n; }
  rotulo(leve ? 'Leste' : 'Leste, sol nasce', new T.Vector3(RA + 12, 0, 0), 'ponto'); rotulo(leve ? 'Oeste' : 'Oeste, sol se põe', new T.Vector3(-RA - 12, 0, 0), 'ponto'); rotulo('Norte', new T.Vector3(0, 0, -RA + 4), 'ponto'); rotulo('Sul', new T.Vector3(0, 0, RA - 8), 'ponto');
  rotulo('Portaria', mundo(gx, 8, gz), 'lugar'); for (const g of GOU) rotulo('Espaço gourmet', mundo(...((p) => [p[0], 6, p[1]])(px((g[0][0] + g[0][2]) / 2, g[0][1]))), 'lugar'); for (const [x, y] of QUI) rotulo('Quiosque', mundo(...((p) => [p[0], 7, p[1]])(px(x, y))), 'lugar'); for (const [x, y] of PLA) rotulo('Playground', mundo(...((p) => [p[0], 5, p[1]])(px(x, y))), 'lugar');
  const alvoR = rotulo('', new T.Vector3(), 'alvo'); alvoR.e.hidden = true;

  // câmera
  const ctl = new T.OrbitControls(cam, R.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: 0.09, minDistance: 6, maxDistance: 620, maxPolarAngle: 1.52, enableZoom: false, screenSpacePanning: false }); ctl.addEventListener('change', () => { if (cam.position.distanceTo(marco) > cam.position.distanceTo(ctl.target) * (mexia ? 0.002 : 0.01)) { mov = performance.now(); marco.copy(cam.position); } ctl.maxPolarAngle = 1.52 - 0.3 * Math.max(0, Math.min(1, (cam.position.distanceTo(ctl.target) - 70) / 130)); pedir(); }); // de longe, a câmera não desce até o chão
  R.domElement.addEventListener('pointerdown', () => { ctl.enableZoom = true; voo = null; palco.classList.add('usou'); }); R.domElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !document.fullscreenElement) ctl.enableZoom = false; });
  let voo = null; const suave = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const voar = (pos, alvo, ms = 1300) => { if (calmo) { cam.position.copy(pos); ctl.target.copy(alvo); ctl.update(); pedir(); return; } voo = { p0: cam.position.clone(), a0: ctl.target.clone(), p1: pos, a1: alvo, t0: performance.now(), ms }; };
  const aspecto = () => Math.max(1, 1.2 / cam.aspect);
  let longeMax = 620; const nevoa = () => { const a = aspecto(); ctl.maxDistance = longeMax * a; if (longeMax < 620) { sc.fog.near = 430 * a; sc.fog.far = 1000 * a; } };
  const VISTAS = {
    aerea: () => [new T.Vector3(40, 235, 330).multiplyScalar(aspecto()), new T.Vector3(0, 0, 8)],
    planta: () => [mundo(0, 400 * Math.max(1, 1.2 / cam.aspect), 1), new T.Vector3(0, 0, 0)],
    entrada: () => [mundo(gx - 30, 19 * aspecto(), gz + 50 * aspecto()), mundo(gx + 1, 3, gz - 8)],
    praca: () => [mundo(-22, 26, 104), mundo(-24, 3, 44)],
  };
  const PE = { nascente: [1, 0], poente: [-1, 0], norte: [0, -1], sul: [0, 1] }; // direção no eixo da planta
  const ponto = (b, f, a) => { const B = BLOCOS.find((x) => x.n === b), t = (f - 1) % 2, v = new T.Vector3(DX[(f - 1) % 4] + (t ? LG - 8.1 : 8.1), (a - 1) * HP + 1.65, FR - 1.1); if (f > 4) v.applyMatrix4(giro180); v.applyMatrix4(mBloco(B)); return v.applyAxisAngle(new T.Vector3(0, 1, 0), TH); };
  const limpar = () => { sc.fog.near = 520; };

  const api = {
    pintar() {
      const c = new T.Color(), neutro = new T.Color(0xd9d5cb), claro = new T.Color(0xefece5), branco = new T.Color(0xfbfaf6), oliva = new T.Color(0x66702f), sel = new T.Color(0x0b428a), cinza = new T.Color(0x6f757f), cinzaC = new T.Color(0x9aa0a9), selInd = new T.Color(0x23272e), disp = est.modo === 'disp', verde = new T.Color(0x2f9e62), verdeC = new T.Color(0x9fdcb9), tijolo = new T.Color(0xc0392b), tijoloC = new T.Color(0xe9a093);
      ids.forEach((l, t) => { l.forEach((u, i) => {
        const k = face(u.bloco, u.final), casa = est.filtro === 'todos' || est.filtro === k, esc = u.bloco === est.bloco && u.andar === est.andar && u.final === est.final, ind = fora(u.bloco, u.andar, u.final);
        c.set(FACES[k].cor);
        malhas[t].quarto.setColorAt(i, esc ? (ind ? selInd : sel) : ind ? (disp ? tijolo : cinza) : !casa ? neutro : disp ? verde : est.cores ? c : oliva);
        malhas[t].sala.setColorAt(i, esc ? (ind ? selInd : sel) : ind ? (disp ? tijoloC : cinzaC) : !casa ? claro : disp ? verdeC : est.cores ? c.clone().lerp(branco, 0.62) : branco); });
      malhas[t].quarto.instanceColor.needsUpdate = malhas[t].sala.instanceColor.needsUpdate = true; });
      rot.forEach((o) => o.bloco && o.e.classList.toggle('ativo', o.bloco === est.bloco));
      alvoR.e.hidden = !est.final; if (est.final) { alvoR.v.copy(ponto(est.bloco, est.final, est.andar)); const i = fora(est.bloco, est.andar, est.final); alvoR.e.textContent = `Apto ${apto(est.andar, est.final)}${i ? ' · Indisponível' : ''}`; alvoR.e.classList.toggle('ind', i); }
      pedir();
    },
    marcar(lista) { for (const [b, u] of lista) { const a = Math.floor(u / 100), f = u % 100, [dx, dz] = PE[face(b, f)]; const o = rotulo(String(u), ponto(b, f, a).addScaledVector(mundo(dx, 0, dz), 2), 'indis', () => escolher({ bloco: b, andar: a, final: f })); o.n = mundo(dx, 0, dz); o.e.setAttribute('aria-label', `Bloco ${b}, apartamento ${u}, indisponível`); } },
    irBloco() {
      const B = BLOCOS.find((x) => x.n === est.bloco), k = est.final ? face(est.bloco, est.final) : est.filtro !== 'todos' && [face(est.bloco, 1), face(est.bloco, 5)].includes(est.filtro) ? est.filtro : face(est.bloco, 1);
      const [dx, dz] = PE[k], d = 66 * aspecto(); limpar(); voar(mundo(B.c[0] + dx * d + dz * 24, 40 * aspecto(), B.c[1] + dz * d - dx * 24), mundo(B.c[0], 5, B.c[1]));
    },
    janela() {
      const k = face(est.bloco, est.final), [dx, dz] = PE[k], p = ponto(est.bloco, est.final, est.andar), n = mundo(dx, 0, dz);
      voar(p.clone().addScaledVector(n, 2.2).setY(p.y + 0.5), p.clone().addScaledVector(n, 16).setY(p.y - 0.4), 1600);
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
  const ray = new T.Raycaster(), pt = new T.Vector2(), alvos = malhas.flatMap((m) => [m.quarto, m.sala]); let ini = null; const dica = $('[data-c4-mini]');
  const achar = (e) => { const r = R.domElement.getBoundingClientRect(); pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(alvos, false)[0]; return h ? ids[malhas.findIndex((m) => m.quarto === h.object || m.sala === h.object)][h.instanceId] : null; };
  R.domElement.addEventListener('pointerdown', (e) => { ini = [e.clientX, e.clientY]; });
  R.domElement.addEventListener('pointerup', (e) => { if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 6) return; const u = achar(e); if (u) { escolher(u, u.bloco !== est.bloco); } });
  let ult = 0; R.domElement.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons || performance.now() - ult < 40) return; ult = performance.now(); const u = achar(e); R.domElement.style.cursor = u ? 'pointer' : 'grab'; dica.hidden = !u; if (u) { const r = palco.getBoundingClientRect(), k = face(u.bloco, u.final); dica.textContent = `Bloco ${u.bloco} · Apto ${apto(u.andar, u.final)} · ${fora(u.bloco, u.andar, u.final) ? 'Indisponível' : FACES[k].curto}`; dica.style.transform = `translate(${Math.min(e.clientX - r.left + 14, r.width - 230)}px, ${e.clientY - r.top + 14}px)`; } });
  R.domElement.addEventListener('pointerleave', () => { dica.hidden = true; });

  const tam = () => { const w = palco.clientWidth, h = palco.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); nevoa(); pedir(); };
  new ResizeObserver(tam).observe(palco); tam();
  const v3 = new T.Vector3(), v4 = new T.Vector3(), agulha = $('[data-c4-agulha]');
  function rotulos() {
    const w = palco.clientWidth, h = palco.clientHeight, dist = cam.position.distanceTo(ctl.target);
    for (const o of rot) { if (o.e.hidden) continue; v3.copy(o.v).project(cam); const lugar = o.e.classList.contains('lugar'), num = o.e.classList.contains('num'), pto = o.e.classList.contains('ponto'); if (pto && w > 700 && Math.abs(v3.x) < 1.3 && Math.abs(v3.y) < 1.2) { const mx = 1 - 140 / w, my = 1 - 34 / h; v3.x = Math.max(-mx, Math.min(mx, v3.x)); v3.y = Math.max(-my, Math.min(my, v3.y)); } const vis = (!o.n || v4.copy(cam.position).sub(o.v).dot(o.n) > 0) && v3.z < 1 && Math.abs(v3.x) < 1.02 && Math.abs(v3.y) < 1.02 && (!lugar || dist < 135) && !(num && dist < 20) && !(pto && dist > 25 && dist < 190); o.e.style.visibility = vis ? 'visible' : 'hidden'; if (vis) o.e.style.transform = `translate(-50%,-50%) translate(${((v3.x + 1) / 2) * w}px,${((1 - v3.y) / 2) * h}px)`; }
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
  if (!calmo) { cam.position.copy(p.clone().multiplyScalar(1.35).applyAxisAngle(new T.Vector3(0, 1, 0), -0.7)); voar(p, a, 2400); }
  return api;
}

// ── Ligações ──────────────────────────────────────────────────────────────
raiz.addEventListener('click', async (e) => {
  const b = e.target.closest('button, a'); if (!b) return; const d = b.dataset;
  if (d.filtro) { est.filtro = est.filtro === d.filtro ? 'todos' : d.filtro; if (est.final && est.filtro !== 'todos' && face(est.bloco, est.final) !== est.filtro) est.final = null; painel(); endereco(); cena?.pintar(); }
  else if (d.bloco) escolher({ bloco: +d.bloco, final: null });
  else if (d.andar) escolher({ andar: +d.andar, final: est.final }, !!est.final);
  else if (d.final) { escolher({ final: +d.final }); if (leve) $('[data-c4-ficha]').scrollIntoView({ block: 'nearest', behavior: calmo ? 'auto' : 'smooth' }); }
  else if (d.ir) { const [bl, f] = d.ir.split('-').map(Number); escolher({ bloco: bl, final: f }); }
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
  const m = location.hash.match(/^#bloco-(\d+)(?:-apto-(\d)0([1-8]))?$/); if (!m || +m[1] < 1 || +m[1] > 14 || (m[2] && (+m[2] < 1 || +m[2] > 4))) return false;
  escolher({ bloco: +m[1], andar: m[2] ? +m[2] : 1, final: m[3] ? +m[3] : null }); return true;
}
addEventListener('hashchange', () => { if (doEndereco()) raiz.scrollIntoView({ block: 'start', behavior: calmo ? 'auto' : 'smooth' }); });
try { cena = montar(); } catch (erro) { console.warn('Maquete 3D indisponível neste aparelho', erro); palco.classList.add('sem3d'); }
if (cena) cena.pintar(); painel(); dia(new Date()); doEndereco(); buscarSituacao();

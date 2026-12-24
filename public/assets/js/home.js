// Página inicial: renda que escolhe o empreendimento, relógio do sol e cabeçalho sobre a foto.
const topo = document.querySelector('.topo');
const rolar = () => topo.classList.toggle('rolou', scrollY > 24);
addEventListener('scroll', rolar, { passive: true }); rolar();

const hero = document.querySelector('[data-renda]'), campo = document.querySelector('#hm-renda');
const ops = [...hero.querySelectorAll('[data-op]')], ids = ops.map((o) => o.dataset.op);
let atual = ids[0];
function mostrar(id) {
  atual = id;
  for (const f of hero.querySelectorAll('[data-foto]')) {
    f.classList.toggle('on', f.dataset.foto === id);
    if (f.dataset.foto === id) f.querySelector('img').loading = 'eager';
  }
  for (const n of hero.querySelectorAll('[data-nome]')) n.hidden = n.dataset.nome !== id;
  for (const o of ops) o.classList.toggle('atual', o.dataset.op === id);
  for (const b of hero.querySelectorAll('[data-ir]')) b.toggleAttribute('aria-current', b.dataset.ir === id);
}

// A capa passa pelos quatro sozinha e volta ao Águas do Cerrado entre um e outro, por mais tempo.
const roteiro = ids.slice(1).flatMap((id) => [ids[0], id]), parar = hero.querySelector('[data-parar]');
let passo = 0, tempo = 0, rodando = false;
const agendar = () => { clearTimeout(tempo); if (rodando) tempo = setTimeout(avancar, atual === ids[0] ? 6500 : 4000); };
function avancar() {
  if (!document.hidden && !hero.matches(':has(a:hover, a:focus-visible)')) { passo = (passo + 1) % roteiro.length; mostrar(roteiro[passo]); }
  agendar();
}
function rodar(sim) {
  rodando = sim; parar.textContent = sim ? 'Pausar' : 'Passar fotos';
  if (sim) passo = Math.max(0, roteiro.indexOf(atual));
  agendar();
}
parar.addEventListener('click', () => rodar(!rodando));
for (const b of hero.querySelectorAll('[data-ir]')) b.addEventListener('click', () => { rodar(false); mostrar(b.dataset.ir); });
for (const b of hero.querySelectorAll('[data-passo]')) b.addEventListener('click', () => {
  rodar(false); mostrar(ids[(ids.indexOf(atual) + +b.dataset.passo + ids.length) % ids.length]);
});

function atualizar() {
  const v = +campo.value;
  hero.querySelector('[data-valor]').textContent = `R$ ${v.toLocaleString('pt-BR')}${v === +campo.max ? ' ou mais' : ''}`;
  campo.style.setProperty('--p', `${(v - campo.min) / (campo.max - campo.min) * 100}%`);
  for (const o of ops) o.classList.toggle('fora', v < +o.dataset.de || v > +o.dataset.ate);
  mostrar(ops.find((o) => v <= +o.dataset.foco).dataset.op);
}
campo.addEventListener('input', () => { rodar(false); atualizar(); });
atualizar(); rodar(!matchMedia('(prefers-reduced-motion: reduce)').matches);
for (const o of ops) {
  o.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') mostrar(o.dataset.op); });
  o.addEventListener('click', () => { try { localStorage.setItem('vitrya-renda', campo.value); } catch { /* segue sem preencher */ } });
}

const video = document.querySelector('[data-sol]'), relogio = document.querySelector('[data-hora]'), pausa = document.querySelector('[data-pausa]');
let querTocar = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const rotulo = () => { pausa.textContent = video.paused ? 'Passar o dia' : 'Pausar'; };
const passar = () => {
  if (!video.duration) return;
  const m = Math.round((6.3 + video.currentTime / video.duration * 11.3) * 60 / 5) * 5;
  relogio.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
video.addEventListener('timeupdate', passar);
video.addEventListener('play', rotulo); video.addEventListener('pause', rotulo); rotulo();
pausa.addEventListener('click', () => { querTocar = video.paused; if (querTocar) video.play().catch(() => {}); else video.pause(); });
new IntersectionObserver(([e]) => { if (e.isIntersecting && querTocar) video.play().catch(() => {}); else video.pause(); }, { threshold: 0.25 }).observe(video);

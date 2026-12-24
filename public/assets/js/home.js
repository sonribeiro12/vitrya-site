// Página inicial: renda que escolhe o empreendimento, relógio do sol e cabeçalho sobre a foto.
const topo = document.querySelector('.topo');
const rolar = () => topo.classList.toggle('rolou', scrollY > 24);
addEventListener('scroll', rolar, { passive: true }); rolar();

const busca = document.querySelector('[data-renda]'), campo = document.querySelector('#hm-renda');
const ops = [...busca.querySelectorAll('[data-op]')], fotos = [...busca.querySelectorAll('[data-foto]')];
const mostrar = (id) => fotos.forEach((f) => {
  const on = f.dataset.foto === id; f.classList.toggle('on', on);
  if (on) f.querySelector('img').loading = 'eager';
});
let principal = 'aguas';
function atualizar() {
  const v = +campo.value;
  busca.querySelector('[data-valor]').textContent = `R$ ${v.toLocaleString('pt-BR')}${v === +campo.max ? ' ou mais' : ''}`;
  campo.style.setProperty('--p', `${(v - campo.min) / (campo.max - campo.min) * 100}%`);
  for (const o of ops) {
    const serve = v >= +o.dataset.de && v <= +o.dataset.ate;
    o.classList.toggle('fora', !serve);
    if (serve) principal = o.dataset.op;
  }
  mostrar(principal);
}
campo.addEventListener('input', atualizar); atualizar();
for (const o of ops) {
  o.addEventListener('pointerenter', () => mostrar(o.dataset.op));
  o.addEventListener('pointerleave', () => mostrar(principal));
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

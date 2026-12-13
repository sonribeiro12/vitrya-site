import { EMPREENDIMENTOS, lerValor, brl } from './sim.js';

const EXEMPLOS = {
  aguas: { nome: 'Maria', idade: '31', renda: '3.400' },
  primavera: { nome: 'Maria', idade: '31', renda: '6.000', primeiro: 'sim' },
  saomiguel: { nome: 'Maria', nascimento: '1991-06-01', renda: '7.500', primeiro: 'sim' },
  santoangelo: { nome: 'Maria', idade: '31', renda: '3.500' },
};

function montar(form) {
  const $ = (s) => form.querySelector(s);
  const saida = $('[data-resultado]');
  const alerta = $('[data-alerta]');
  let ultimoTexto = '';

  const atual = () => form.querySelector('input[name="emp"]:checked').value;

  function ajustarCampos() {
    const campos = EMPREENDIMENTOS[atual()].campos;
    for (const el of form.querySelectorAll('[data-campo]')) {
      el.hidden = !campos.includes(el.dataset.campo);
    }
  }

  function preencherExemplo() {
    const ex = EXEMPLOS[atual()];
    $('#sim-nome').value = ex.nome;
    $('#sim-idade').value = ex.idade ?? '';
    $('#sim-nasc').value = ex.nascimento ?? '';
    $('#sim-renda').value = ex.renda;
    for (const r of form.querySelectorAll('input[name="primeiro"]')) r.checked = r.value === ex.primeiro;
    for (const id of ['#sim-fgts', '#sim-avista', '#sim-sinal']) $(id).value = '';
  }

  function ler() {
    const opcional = (id) => {
      const v = lerValor($(id).value);
      return Number.isFinite(v) ? v : null;
    };
    const primeiro = form.querySelector('input[name="primeiro"]:checked');
    return {
      nome: $('#sim-nome').value.trim() || 'cliente',
      idade: parseInt($('#sim-idade').value, 10),
      nascimento: $('#sim-nasc').value,
      renda: lerValor($('#sim-renda').value),
      primeiro: primeiro ? primeiro.value === 'sim' : null,
      fgts: opcional('#sim-fgts') ?? 0,
      avista: opcional('#sim-avista') ?? 0,
      sinalDesejado: opcional('#sim-sinal'),
    };
  }

  function calcular(exemplo = false) {
    const emp = EMPREENDIMENTOS[atual()];
    const dados = ler();
    let r;
    if (emp.campos.includes('idade') && !(dados.idade >= 18 && dados.idade <= 110)) {
      r = { ok: false, mensagem: 'Informe a idade do comprador mais velho (18 anos ou mais).' };
    } else {
      r = emp.calc(dados);
    }
    if (!r.ok) {
      saida.hidden = true;
      alerta.hidden = false;
      alerta.textContent = r.mensagem;
      return;
    }
    alerta.hidden = true;
    saida.hidden = false;
    ultimoTexto = r.texto;
    $('[data-titulo]').textContent = `${r.empreendimento} · ${r.programa}`;
    $('[data-selo]').textContent = exemplo ? 'Exemplo' : 'Estimativa';
    $('[data-selo]').className = exemplo ? 'selo exemplo' : 'selo';
    $('[data-numeros]').innerHTML = r.resumo
      .map(([rotulo, valor]) => `<div><dt>${rotulo}</dt><dd>R$ ${brl(valor)}</dd></div>`)
      .join('');
    $('[data-mensagem]').textContent = r.texto;
    $('[data-avisos]').textContent = r.avisos.join(' ');
    $('[data-avisos]').hidden = r.avisos.length === 0;
    $('[data-whats]').href = `https://wa.me/?text=${encodeURIComponent(r.texto)}`;
    if (!exemplo) saida.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); calcular(false); });
  for (const r of form.querySelectorAll('input[name="emp"]')) {
    r.addEventListener('change', () => { ajustarCampos(); preencherExemplo(); calcular(true); });
  }
  $('[data-copiar]').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(ultimoTexto);
      b.textContent = 'Copiado';
    } catch {
      const sel = window.getSelection();
      const faixa = document.createRange();
      faixa.selectNodeContents($('[data-mensagem]'));
      sel.removeAllRanges(); sel.addRange(faixa);
      b.textContent = 'Selecionado: copie';
    }
    setTimeout(() => { b.textContent = 'Copiar texto'; }, 2200);
  });

  // Empreendimento inicial: ?e=aguas na URL ou o definido pela página.
  const pedido = new URLSearchParams(location.search).get('e') || form.dataset.inicial;
  const inicial = form.querySelector(`input[name="emp"][value="${CSS.escape(pedido || 'aguas')}"]`);
  if (inicial) inicial.checked = true;
  ajustarCampos();
  preencherExemplo();
  calcular(true);
}

for (const f of document.querySelectorAll('form[data-simulador]')) montar(f);

// Vitrine: destaques que giram no topo. Sem JS, o primeiro quadro fica visível.
for (const v of document.querySelectorAll('[data-vitrine]')) {
  const quadros = [...v.querySelectorAll('[data-quadro]')];
  const abas = [...v.querySelectorAll('[data-aba]')];
  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let atual = 0, relogio = null, pausado = false;

  const mostrar = (n, rolarAba = true) => {
    atual = (n + quadros.length) % quadros.length;
    quadros.forEach((q, i) => {
      q.classList.toggle('ativo', i === atual);
      q.toggleAttribute('inert', i !== atual);
      const img = q.querySelector('img[loading="lazy"]');
      if (img && Math.abs(i - atual) <= 1) img.loading = 'eager';
    });
    abas.forEach((a, i) => a.setAttribute('aria-selected', String(i === atual)));
    if (rolarAba) {
      const faixa = abas[atual].parentElement;
      faixa.scrollTo({ left: abas[atual].offsetLeft - faixa.offsetLeft - 16, behavior: calmo ? 'auto' : 'smooth' });
    }
  };
  const agendar = () => {
    clearInterval(relogio);
    if (!calmo && !pausado) relogio = setInterval(() => mostrar(atual + 1), 6500);
  };

  abas.forEach((a, i) => a.addEventListener('click', () => { mostrar(i); agendar(); }));
  v.querySelector('[data-anterior]').addEventListener('click', () => { mostrar(atual - 1); agendar(); });
  v.querySelector('[data-proximo]').addEventListener('click', () => { mostrar(atual + 1); agendar(); });
  for (const [entra, sai] of [['mouseenter', 'mouseleave'], ['focusin', 'focusout']]) {
    v.addEventListener(entra, () => { pausado = true; agendar(); });
    v.addEventListener(sai, () => { pausado = false; agendar(); });
  }
  document.addEventListener('visibilitychange', () => { pausado = document.hidden; agendar(); });

  let x0 = null;
  v.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  v.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 45) { mostrar(atual + (dx < 0 ? 1 : -1)); agendar(); }
    x0 = null;
  }, { passive: true });

  mostrar(0, false);
  agendar();
}

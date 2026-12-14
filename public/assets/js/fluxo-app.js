import { calcularFluxo, lerCampos, lerPalavras, lerValor, mtParPorRenda, brl, PADRAO } from './fluxo.js';

const OCR = 'https://cdn.jsdelivr.net/npm/tesseract.js@7/dist/tesseract.min.js';
const form = document.querySelector('form[data-fluxo]');

if (form) {
  const $ = (s) => form.querySelector(s);
  const estado = $('[data-estado]');
  const saida = $('[data-resultado]');
  const alerta = $('[data-alerta]');
  const CAMPOS = {
    nome: ['#fx-nome', 'nome do cliente'], aprovado: ['#fx-aprovado', 'valor aprovado'],
    prestacao: ['#fx-prestacao', 'parcela do financiamento'], prazo: ['#fx-prazo', 'prazo'],
    renda: ['#fx-renda', 'renda familiar'], subFederal: ['#fx-federal', 'subsídio federal'], subEstadual: ['#fx-estadual', 'MT PAR'],
    subMunicipal: ['#fx-municipal', 'terreno'], fgts: ['#fx-fgts', 'FGTS'],
  };
  let ultimo = null;

  const dinheiro = (v) => brl(Math.round(v * 100));
  const num = (s, padrao = 0) => { const v = lerValor($(s).value); return Number.isFinite(v) ? v : padrao; };
  const avisar = (texto, tipo = '') => { estado.hidden = !texto; estado.textContent = texto; estado.dataset.tipo = tipo; };

  function preencher(achados) {
    const lidos = [];
    const faltam = [];
    for (const [chave, [seletor, rotulo]] of Object.entries(CAMPOS)) {
      const campo = $(seletor);
      campo.classList.remove('lido');
      if (achados[chave] === undefined) { if (chave === 'subEstadual' && !achados.renda) faltam.push('renda familiar (define o MT PAR)'); else if (chave !== 'nome' && chave !== 'fgts') faltam.push(rotulo); continue; }
      campo.value = typeof achados[chave] === 'number' && chave !== 'prazo' ? dinheiro(achados[chave]) : achados[chave];
      campo.classList.add('lido');
      lidos.push(rotulo);
    }
    if (achados.tabela) $('#fx-tabela').value = achados.tabela;
    if (!lidos.length) return avisar('Não consegui identificar os valores. Digite nos campos abaixo ou tente um print mais nítido, sem cortar os rótulos.', 'erro');
    const extra = [];
    const regra = mtParPorRenda(achados.renda);
    if (regra && achados.mtParNoSistema !== undefined && achados.mtParNoSistema !== regra.valor) {
      extra.push(`MT PAR pela renda (Faixa ${regra.faixa}): R$ ${dinheiro(regra.valor)}. O sistema mostra R$ ${dinheiro(achados.mtParNoSistema)}; vale a faixa de renda.`);
    } else if (regra) {
      extra.push(`MT PAR pela renda: Faixa ${regra.faixa}, R$ ${dinheiro(regra.valor)}.`);
    } else if (achados.renda > 13000) {
      extra.push('Renda acima de R$ 13.000: confirme o MT PAR com o responsável comercial.');
    }
    if (achados.avaliacao && Math.abs(achados.avaliacao - num('#fx-imovel', PADRAO.imovel)) > 0.005) {
      extra.push(`A avaliação no print é R$ ${dinheiro(achados.avaliacao)}, diferente do valor do imóvel preenchido.`);
    }
    avisar(`Li ${lidos.length} campo${lidos.length > 1 ? 's' : ''}: ${lidos.join(', ')}.${faltam.length ? ` Confira e complete: ${faltam.join(', ')}.` : ''} Confira todos os valores com o print antes de gerar.${extra.length ? ` ${extra.join(' ')}` : ''}`, extra.some((t) => !t.startsWith('MT PAR pela renda:')) ? 'aviso' : 'ok');
  }

  // ── Leitura de imagem no próprio navegador (a imagem não sai do aparelho) ──
  let carregando = null;
  const carregarOcr = () => carregando ??= new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = OCR; s.onload = ok; s.onerror = () => { carregando = null; erro(new Error('leitor')); };
    document.head.append(s);
  });

  async function ampliar(arquivo) {
    const img = await createImageBitmap(arquivo);
    const fator = img.width < 1800 ? 2 : 1;
    const tela = document.createElement('canvas');
    tela.width = img.width * fator; tela.height = img.height * fator;
    const c = tela.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, tela.width, tela.height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, 0, 0, tela.width, tela.height);
    return tela;
  }

  let posicoes = {};
  async function lerImagens(arquivos) {
    const imagens = [...arquivos].filter((a) => a.type.startsWith('image/'));
    if (!imagens.length) return avisar('Envie uma imagem (print da tela).', 'erro');
    avisar('Preparando o leitor de imagem…');
    let worker;
    try {
      await carregarOcr();
      worker = await window.Tesseract.createWorker('por', 1, {
        logger: (m) => { if (m.status === 'recognizing text') avisar(`Lendo o print… ${Math.round(m.progress * 100)}%`); },
      });
      let texto = $('#fx-texto').value;
      const porPosicao = posicoes; // acumula entre envios: o 2º print não pode apagar o que o 1º leu por posição
      for (const arquivo of imagens) {
        const { data } = await worker.recognize(await ampliar(arquivo), {}, { text: true, blocks: true });
        texto += `\n${data.text}`;
        const palavras = (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)))
          .map((w) => ({ text: w.text, ...w.bbox }));
        Object.assign(porPosicao, lerPalavras(palavras));
      }
      $('#fx-texto').value = texto.trim();
      preencher({ ...lerCampos(texto), ...porPosicao });
    } catch {
      avisar('Não foi possível ler a imagem agora. Cole o texto ou digite os valores nos campos.', 'erro');
    } finally {
      if (worker) worker.terminate();
    }
  }

  // Ao digitar a renda, o MT PAR acompanha a faixa.
  $('#fx-renda').addEventListener('input', () => {
    const regra = mtParPorRenda(lerValor($('#fx-renda').value));
    if (regra) $('#fx-estadual').value = dinheiro(regra.valor);
  });
  $('#fx-print').addEventListener('change', (e) => { lerImagens(e.target.files); e.target.value = ''; });
  document.addEventListener('paste', (e) => {
    const imgs = [...(e.clipboardData?.files || [])].filter((a) => a.type.startsWith('image/'));
    if (imgs.length) { e.preventDefault(); lerImagens(imgs); }
  });
  const zona = $('[data-zona]');
  for (const ev of ['dragenter', 'dragover']) zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add('sobre'); });
  for (const ev of ['dragleave', 'drop']) zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.remove('sobre'); });
  zona.addEventListener('drop', (e) => lerImagens(e.dataTransfer.files));
  $('[data-ler-texto]').addEventListener('click', () => {
    const t = $('#fx-texto').value.trim();
    if (!t) return avisar('Cole aqui o texto copiado do sistema.', 'erro');
    preencher(lerCampos(t));
  });
  $('[data-limpar]').addEventListener('click', () => {
    form.reset(); posicoes = {}; saida.hidden = true; alerta.hidden = true; avisar(''); ultimo = null;
    for (const c of form.querySelectorAll('.lido')) c.classList.remove('lido');
  });

  // ── Cálculo e saída ────────────────────────────────────────────────────────
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = calcularFluxo({
      nome: $('#fx-nome').value, imovel: num('#fx-imovel', PADRAO.imovel), aprovado: num('#fx-aprovado'),
      prestacao: num('#fx-prestacao'), prazo: parseInt($('#fx-prazo').value, 10) || null, tabela: $('#fx-tabela').value,
      subFederal: num('#fx-federal'), subEstadual: num('#fx-estadual'), subMunicipal: num('#fx-municipal'),
      fgts: num('#fx-fgts'), documentacao: num('#fx-doc', PADRAO.documentacao),
      plano: form.querySelector('input[name="plano"]:checked').value, fiador: $('#fx-fiador').checked,
    });
    if (!r.ok) { saida.hidden = true; alerta.hidden = false; alerta.textContent = r.mensagem; return; }
    alerta.hidden = true; saida.hidden = false; ultimo = r;
    $('[data-titulo]').textContent = `Águas do Cerrado · ${r.nome || 'cliente aprovado'}`;
    $('[data-selo]').textContent = r.pendente ? 'Confirmar' : 'Aprovado';
    $('[data-selo]').className = r.pendente ? 'selo exemplo' : 'selo';
    $('[data-numeros]').innerHTML = r.resumo.map(([rot, v]) => `<div><dt>${rot}</dt><dd>R$ ${brl(v)}</dd></div>`).join('');
    $('[data-mensagem]').textContent = r.texto;
    $('[data-whats]').href = `https://wa.me/?text=${encodeURIComponent(r.texto)}`;
    saida.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });

  $('[data-copiar]').addEventListener('click', async (e) => {
    if (!ultimo) return;
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(ultimo.texto); b.textContent = 'Copiado'; } catch { b.textContent = 'Selecione e copie'; }
    setTimeout(() => { b.textContent = 'Copiar texto'; }, 1800);
  });

  const folha = document.querySelector('[data-proposta]');
  $('[data-pdf]').addEventListener('click', () => {
    if (!ultimo || !folha) return;
    const r = ultimo;
    const p = (k) => folha.querySelector(`[data-p="${k}"]`);
    const limpo = (t) => t.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
    p('primeiro').textContent = r.nome ? r.nome.split(/\s+/)[0] : 'você';
    p('nome').textContent = r.nome || 'Não informado';
    p('programa').textContent = `R$ ${brl(r.aprovado)}${r.tabela ? ` · ${r.tabela}` : ''}`;
    p('data').textContent = new Date().toLocaleDateString('pt-BR');
    p('destaques').innerHTML = r.resumo.slice(0, 3).map(([rot, v]) => `<div><small>${rot}</small><b>R$ ${brl(v)}</b></div>`).join('<i>+</i>');
    p('numeros').innerHTML = r.resumo.map(([rot, v]) => `<div><dt>${rot}</dt><dd>R$ ${brl(v)}</dd></div>`).join('');
    const corpo = r.texto.split('\n').slice(4).join('\n').replace(/\p{Extended_Pictographic}️?\s?/gu, '').trim();
    p('texto').innerHTML = limpo(corpo).replace(/\*([^*\n]+)\*/g, '<b>$1</b>');
    p('avisos').hidden = true;
    const titulo = document.title;
    document.title = `Condição aprovada Águas do Cerrado - ${r.nome || 'cliente'}`;
    window.addEventListener('afterprint', () => { document.title = titulo; }, { once: true });
    window.print();
  });
}

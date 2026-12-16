import { SECOES, blocoTexto, cpfPontuado, dataMO, LIMITES, MOS, MO_LAYOUT, nomeArquivoMO, pessoasMO, TIPOS } from './cadastro.js';

const PDFLIB = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
const form = document.querySelector('form[data-cadastro]');

if (form) {
  const API = form.dataset.api;
  const $ = (s) => form.querySelector(s);
  const estado = $('[data-estado]');
  const lista = $('[data-arquivos]');
  const saida = $('[data-resultado]');
  const botao = $('[data-ler]');
  const codigo = $('#cd-codigo');
  let arquivos = [];
  let proponentes = [];

  const avisar = (texto, tipo = '') => { estado.hidden = !texto; estado.textContent = texto; estado.dataset.tipo = tipo; };
  const el = (tag, props = {}, filhos = []) => { const no = Object.assign(document.createElement(tag), props); no.append(...filhos); return no; };
  const tamanho = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

  // ── Acesso: vem no link dos corretores (#acesso=…) ou é digitado uma vez ──
  // O trecho depois do # não vai para o servidor do site e sai da barra de endereço ao abrir.
  const CHAVE = 'vitrya-cadastro-codigo';
  const acesso = $('[data-acesso]');
  const acessoErro = $('[data-acesso-erro]');
  const liberar = $('[data-liberar]');
  const copiarLink = $('[data-copiar-link]');
  let senha = '';
  const guardar = (valor) => { senha = valor; try { valor ? localStorage.setItem(CHAVE, valor) : localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ } };
  const mostrarAcesso = () => { acesso.hidden = Boolean(senha); copiarLink.hidden = !senha; };

  function lerDoLink() {
    const doLink = new URLSearchParams(location.hash.slice(1)).get('acesso');
    if (!doLink) return;
    guardar(doLink.trim());
    history.replaceState(null, '', location.pathname + location.search);
  }
  try { senha = localStorage.getItem(CHAVE) ?? ''; } catch { /* sem armazenamento */ }
  lerDoLink();
  mostrarAcesso();
  window.addEventListener('hashchange', () => { lerDoLink(); mostrarAcesso(); });

  function pedirCodigo(texto) {
    guardar('');
    mostrarAcesso();
    acessoErro.textContent = texto; acessoErro.hidden = false;
    avisar('');
    acesso.scrollIntoView({ block: 'center' });
    codigo.focus({ preventScroll: true });
  }

  async function conferirCodigo() {
    const valor = codigo.value.trim();
    if (!valor) return pedirCodigo('Digite o código ou abra a página pelo link dos corretores.');
    liberar.disabled = true; acessoErro.hidden = true;
    try {
      // Sem arquivos não há leitura nem custo: o servidor só diz se o código vale.
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo: valor, arquivos: [] }) });
      if (r.status === 400) { guardar(valor); codigo.value = ''; mostrarAcesso(); avisar('Aparelho liberado. Agora é só enviar os documentos.', 'ok'); }
      else pedirCodigo(r.status === 401 ? 'Código incorreto. Confira e tente de novo.' : (await r.json().catch(() => ({}))).message ?? 'Não consegui conferir agora. Tente de novo.');
    } catch { pedirCodigo('Sem conexão. Confira a internet e tente de novo.'); }
    liberar.disabled = false;
  }
  liberar.addEventListener('click', conferirCodigo);
  codigo.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); conferirCodigo(); } });
  copiarLink.addEventListener('click', (e) => copiar(`${location.origin}${location.pathname}#acesso=${encodeURIComponent(senha)}`, e.currentTarget));

  // ── Anexos ───────────────────────────────────────────────────────────────
  async function reduzir(arquivo) {
    // Foto de celular chega enorme: reduz no aparelho antes de enviar.
    const img = await createImageBitmap(arquivo);
    const escala = Math.min(1, LIMITES.ladoImagem / Math.max(img.width, img.height));
    if (escala === 1 && arquivo.size < 900000 && arquivo.type === 'image/jpeg') return arquivo;
    const tela = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * escala), height: Math.round(img.height * escala) });
    const ctx = tela.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, tela.width, tela.height);
    ctx.drawImage(img, 0, 0, tela.width, tela.height);
    const blob = await new Promise((ok) => tela.toBlob(ok, 'image/jpeg', 0.86));
    return new File([blob], arquivo.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  }

  async function adicionar(novos) {
    const recusados = [];
    for (const original of novos) {
      if (arquivos.length >= LIMITES.arquivos) { recusados.push(`${original.name} (limite de ${LIMITES.arquivos} arquivos)`); continue; }
      let arquivo = original;
      if (!TIPOS.includes(arquivo.type)) { recusados.push(`${original.name} (use PDF, JPG ou PNG)`); continue; }
      if (arquivo.type !== 'application/pdf') { try { arquivo = await reduzir(arquivo); } catch { recusados.push(`${original.name} (imagem não abriu)`); continue; } }
      if (arquivos.reduce((s, a) => s + a.size, 0) + arquivo.size > LIMITES.bytes) { recusados.push(`${original.name} (passa de 15 MB no total)`); continue; }
      arquivos.push(arquivo);
    }
    desenharLista();
    avisar(recusados.length ? `Não incluí: ${recusados.join('; ')}.` : '', 'aviso');
  }

  function desenharLista() {
    lista.replaceChildren(...arquivos.map((arquivo, i) => el('li', {}, [
      el('b', { className: arquivo.type === 'application/pdf' ? 'pdf' : 'foto', textContent: arquivo.type === 'application/pdf' ? 'PDF' : 'FOTO' }),
      el('span', { textContent: arquivo.name, title: arquivo.name }),
      el('small', { textContent: tamanho(arquivo.size) }),
      el('button', { type: 'button', className: 'tirar', textContent: 'Tirar', onclick: () => { arquivos.splice(i, 1); desenharLista(); } }),
    ])));
    lista.hidden = !arquivos.length;
    botao.disabled = !arquivos.length;
  }

  const zona = $('[data-zona]');
  $('#cd-arquivos').addEventListener('change', (e) => { adicionar([...e.target.files]); e.target.value = ''; });
  for (const tipo of ['dragenter', 'dragover']) zona.addEventListener(tipo, (e) => { e.preventDefault(); zona.classList.add('sobre'); });
  for (const tipo of ['dragleave', 'drop']) zona.addEventListener(tipo, (e) => { e.preventDefault(); zona.classList.remove('sobre'); });
  zona.addEventListener('drop', (e) => adicionar([...e.dataTransfer.files]));
  document.addEventListener('paste', (e) => { const colados = [...(e.clipboardData?.files ?? [])]; if (colados.length) adicionar(colados); });

  // ── Leitura ──────────────────────────────────────────────────────────────
  const base64 = (arquivo) => new Promise((ok, erro) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(String(leitor.result).split(',')[1]);
    leitor.onerror = () => erro(new Error('arquivo'));
    leitor.readAsDataURL(arquivo);
  });

  let relogio = null;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!arquivos.length || botao.disabled) return;
    if (!senha) { pedirCodigo('Falta liberar este aparelho. Abra pelo link dos corretores ou digite o código.'); return; }
    botao.disabled = true;
    saida.hidden = true;
    const inicio = Date.now();
    const tique = () => avisar(`Lendo ${arquivos.length} documento${arquivos.length > 1 ? 's' : ''}… ${Math.round((Date.now() - inicio) / 1000)} s. Costuma levar de 30 segundos a 2 minutos. Não feche a página.`);
    tique(); relogio = setInterval(tique, 1000);
    try {
      const corpo = {
        codigo: senha,
        informado: $('#cd-informado').value.trim(),
        arquivos: await Promise.all(arquivos.map(async (a) => ({ nome: a.name, tipo: a.type, dados: await base64(a) }))),
      };
      const resposta = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
      const dados = await resposta.json().catch(() => ({}));
      if (resposta.status === 401) { pedirCodigo('O acesso deste aparelho mudou. Peça o link novo à Vitrya.'); return; }
      if (!resposta.ok) throw new Error(typeof dados.message === 'string' ? dados.message : 'Não consegui ler agora. Tente de novo em instantes.');
      proponentes = dados.proponentes ?? [];
      mostrar(dados);
      avisar(proponentes.length
        ? `Leitura pronta em ${Math.round((Date.now() - inicio) / 1000)} s. Confira cada campo com o documento antes de colar no sistema.`
        : 'Não identifiquei nenhum proponente nos arquivos. Envie RG ou CNH legível junto dos demais documentos.', proponentes.length ? 'ok' : 'erro');
    } catch (erro) {
      avisar(erro instanceof TypeError ? 'Sem conexão com o leitor. Confira a internet e tente de novo.' : erro.message, 'erro');
    } finally {
      clearInterval(relogio);
      botao.disabled = !arquivos.length;
    }
  });

  // ── Resultado ────────────────────────────────────────────────────────────
  async function copiar(texto, gatilho) {
    try { await navigator.clipboard.writeText(texto); } catch {
      const area = el('textarea', { value: texto }); document.body.append(area); area.select(); document.execCommand('copy'); area.remove();
    }
    const antes = gatilho.textContent;
    gatilho.textContent = 'Copiado'; gatilho.classList.add('feito');
    setTimeout(() => { gatilho.textContent = antes; gatilho.classList.remove('feito'); }, 1400);
  }

  function cartao(p, indice) {
    const corpo = el('div', { className: 'cd-bloco' });
    for (const [titulo, campos] of SECOES) {
      const secao = el('div', { className: 'cd-secao' }, [el('h4', { textContent: titulo })]);
      corpo.append(secao);
      for (const [rotulo, chave] of campos) {
        if (!chave) continue; // decisão do correspondente: fica vazio no bloco
        const fixo = chave === 'pais';
        const entrada = el('input', { type: 'text', value: fixo ? 'BRASIL' : p[chave] ?? '', readOnly: fixo, autocomplete: 'off', spellcheck: false });
        entrada.setAttribute('aria-label', rotulo.replace(/[:*]/g, ''));
        const obrigatorio = rotulo.includes('*');
        const linha = el('div', { className: 'cd-linha' }, [
          el('span', { className: 'cd-rotulo', textContent: rotulo.replace(/[:*]/g, '') }),
          entrada,
          el('button', { type: 'button', className: 'cd-copiar', textContent: 'Copiar', onclick: (e) => copiar(entrada.value, e.currentTarget) }),
        ]);
        const marcar = () => {
          linha.classList.toggle('duvida', (p.duvidosos ?? []).includes(chave) && entrada.value === (p[`_lido_${chave}`] ?? entrada.value));
          linha.classList.toggle('vazio', obrigatorio && !entrada.value.trim());
        };
        p[`_lido_${chave}`] = entrada.value;
        if (!fixo) entrada.addEventListener('input', () => {
          if (chave !== 'email') { const pos = entrada.selectionStart; entrada.value = entrada.value.toUpperCase(); entrada.setSelectionRange(pos, pos); }
          p[chave] = entrada.value.trim(); marcar();
        });
        marcar();
        secao.append(linha);
      }
    }
    for (const dep of p.dependentes ?? []) {
      const secao = el('div', { className: 'cd-secao' }, [el('h4', { textContent: '🟧 10) DEPENDENTE' })]);
      corpo.append(secao);
      for (const [rotulo, chave] of [['CPF DEPENDENTE', 'cpf'], ['NOME DEPENDENTE', 'nome']]) {
        const entrada = el('input', { type: 'text', value: dep[chave] ?? '', oninput: (e) => { dep[chave] = e.target.value.toUpperCase(); } });
        entrada.setAttribute('aria-label', rotulo);
        secao.append(el('div', { className: 'cd-linha' }, [el('span', { className: 'cd-rotulo', textContent: rotulo }), entrada,
          el('button', { type: 'button', className: 'cd-copiar', textContent: 'Copiar', onclick: (e) => copiar(entrada.value, e.currentTarget) })]));
      }
    }
    const tudo = el('button', { type: 'button', className: 'botao contorno', textContent: 'Copiar o bloco inteiro', onclick: (e) => copiar(blocoTexto(p), e.currentTarget) });
    return el('section', { className: 'cd-proponente' }, [
      el('h3', { textContent: `${indice === 0 ? 'Titular' : 'Coproponente'}: ${p.nome || 'sem nome lido'}` }),
      el('p', { className: 'nota', textContent: 'Amarelo = leitura incerta. Vermelho = obrigatório sem comprovação. Você pode corrigir aqui antes de copiar.' }),
      corpo, tudo,
    ]);
  }

  function mostrar(dados) {
    const nos = [];
    if (dados.conferencias?.length) {
      nos.push(el('div', { className: 'cd-conferir' }, [
        el('h3', { textContent: 'Antes de colar, confira' }),
        el('ul', {}, dados.conferencias.map((texto) => el('li', { textContent: texto }))),
      ]));
    }
    proponentes.forEach((p, i) => nos.push(cartao(p, i)));
    if (proponentes.length) nos.push(blocoMO());
    saida.replaceChildren(...nos);
    saida.hidden = false;
    saida.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── MO (autorização de pesquisa): preenchido no aparelho, sobre a matriz ──
  let carregandoPdf = null;
  const carregarPdfLib = () => carregandoPdf ??= new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = PDFLIB; s.onload = ok; s.onerror = () => { carregandoPdf = null; erro(new Error('pdf')); };
    document.head.append(s);
  });

  async function gerarMO(cidade) {
    const conferido = pessoasMO(proponentes);
    if (conferido.erro) throw new Error(conferido.erro);
    await carregarPdfLib();
    const { PDFDocument, StandardFonts } = window.PDFLib;
    const matriz = await fetch(MOS[cidade].arquivo);
    if (!matriz.ok) throw new Error('A matriz do MO não está disponível no site.');
    const pdf = await PDFDocument.load(await matriz.arrayBuffer());
    const fonte = await pdf.embedFont(StandardFonts.Helvetica);
    const [frente, verso] = pdf.getPages();
    const L = MO_LAYOUT;
    const escrever = (pagina, texto, x, y) => pagina.drawText(texto, { x, y: L.altura - y, size: L.tamanho, font: fonte });
    conferido.pessoas.forEach((pessoa, i) => {
      if (fonte.widthOfTextAtSize(pessoa.nome, L.tamanho) > L.larguraNome) throw new Error(`O nome de ${pessoa.nome} não cabe no campo do MO. Gere este MO pelo modelo em Word.`);
      escrever(frente, pessoa.nome, L.xNome, L.linhas[i]);
      escrever(frente, cpfPontuado(pessoa.cpf), L.xCpf, L.linhas[i]);
    });
    const data = dataMO();
    escrever(verso, data.dia, L.data.xDia, L.data.y);
    escrever(verso, data.mes, L.data.xMes, L.data.y);
    escrever(verso, data.ano, L.data.xAno, L.data.y);
    pdf.setTitle(''); pdf.setProducer(''); pdf.setCreator('');
    const url = URL.createObjectURL(new Blob([await pdf.save()], { type: 'application/pdf' }));
    const link = el('a', { href: url, download: nomeArquivoMO(cidade, conferido.pessoas[0].nome) });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function blocoMO() {
    const aviso = el('p', { className: 'estado', hidden: true });
    const botoes = Object.keys(MOS).map((cidade) => el('button', {
      type: 'button', className: 'botao azul', textContent: `Baixar MO ${MOS[cidade].rotulo}`,
      onclick: async (e) => {
        const b = e.currentTarget; b.disabled = true; aviso.hidden = true;
        try { await gerarMO(cidade); } catch (erro) { aviso.textContent = erro.message; aviso.dataset.tipo = 'erro'; aviso.hidden = false; }
        b.disabled = false;
      },
    }));
    return el('section', { className: 'cd-proponente cd-mo' }, [
      el('h3', { textContent: 'MO: autorização de pesquisa cadastral' }),
      el('p', { className: 'nota', textContent: 'Sai com nome, CPF e a data de hoje, usando os dados conferidos acima. As assinaturas ficam em branco: abra o PDF e confira antes de enviar para assinatura.' }),
      el('div', { className: 'cd-botoes' }, botoes), aviso,
    ]);
  }
}

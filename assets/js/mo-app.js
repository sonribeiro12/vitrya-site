import { MOS, cpfPontuado, cpfValido, dataMO, pessoasMO } from './cadastro.js';
import { gerarMO, baixar } from './mo.js';

const form = document.querySelector('form[data-mo]');
if (form) {
  const $ = (s) => form.querySelector(s);
  const alerta = $('[data-alerta]');
  const saida = $('[data-resultado]');
  const segundo = $('[data-segundo]');
  const maisUm = $('[data-mais]');
  const botao = $('[data-gerar]');
  let prontos = [];

  const d = dataMO();
  $('[data-hoje]').textContent = `${d.dia} de ${d.mes.toLowerCase()} de ${d.ano}`;
  const avisar = (texto) => { alerta.hidden = !texto; alerta.textContent = texto; };
  const limparSaida = () => { prontos.forEach((p) => URL.revokeObjectURL(p.url)); prontos = []; saida.hidden = true; };

  for (const campo of form.querySelectorAll('[data-cpf]')) {
    campo.addEventListener('input', () => {
      const n = campo.value.replace(/\D/g, '').slice(0, 11);
      campo.value = n.length === 11 ? cpfPontuado(n) : n;
      campo.classList.toggle('lido', cpfValido(n));
      campo.classList.toggle('ruim', n.length === 11 && !cpfValido(n));
    });
  }
  maisUm.addEventListener('click', () => { segundo.hidden = false; maisUm.hidden = true; $('#mo-nome2').focus(); });
  $('[data-menos]').addEventListener('click', () => { segundo.hidden = true; maisUm.hidden = false; $('#mo-nome2').value = ''; $('#mo-cpf2').value = ''; $('#mo-cpf2').classList.remove('lido', 'ruim'); limparSaida(); });
  // Mudou qualquer dado: o PDF gerado antes deixa de valer.
  form.addEventListener('input', () => { limparSaida(); avisar(''); });
  form.addEventListener('reset', () => { limparSaida(); avisar(''); segundo.hidden = true; maisUm.hidden = false; form.querySelectorAll('.lido, .ruim').forEach((c) => c.classList.remove('lido', 'ruim')); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    limparSaida(); avisar('');
    const escolhidos = [...form.querySelectorAll('input[name="mo"]:checked')].map((c) => c.value);
    if (!escolhidos.length) return avisar('Escolha pelo menos um MO no passo 1.');
    const pessoas = [{ nome: $('#mo-nome').value, cpf: $('#mo-cpf').value }];
    if (!segundo.hidden) pessoas.push({ nome: $('#mo-nome2').value, cpf: $('#mo-cpf2').value });
    const conferido = pessoasMO(pessoas);
    if (conferido.erro) return avisar(conferido.erro);
    const curto = conferido.pessoas.find((p) => !p.nome.includes(' '));
    if (curto) return avisar(`Digite o nome completo de ${curto.nome}, igual ao documento.`);
    botao.disabled = true; botao.textContent = 'Gerando…';
    try {
      for (const chave of escolhidos) prontos.push({ chave, ...(await gerarMO(chave, pessoas)) });
      $('[data-para]').textContent = conferido.pessoas.map((p) => `${p.nome}, CPF ${cpfPontuado(p.cpf)}`).join(' e ');
      $('[data-lista]').replaceChildren(...prontos.map((p) => {
        const li = document.createElement('li');
        const texto = document.createElement('div');
        texto.append(Object.assign(document.createElement('strong'), { textContent: MOS[p.chave].empreendimento }), Object.assign(document.createElement('span'), { textContent: `CCA ${MOS[p.chave].cca} · ${p.nome}` }));
        const ver = Object.assign(document.createElement('a'), { className: 'botao contorno pequeno', href: p.url, target: '_blank', rel: 'noopener', textContent: 'Abrir' });
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'botao azul pequeno', textContent: 'Baixar', onclick: () => baixar(p) });
        li.append(texto, ver, b);
        return li;
      }));
      saida.hidden = false;
      saida.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (erro) { limparSaida(); avisar(erro.message); }
    botao.disabled = false; botao.textContent = 'Gerar MO';
  });
}

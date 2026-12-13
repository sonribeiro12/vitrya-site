// Fluxo de pagamento de cliente aprovado — Águas do Cerrado (Modelo B da operação).
// Funções puras: leitura do texto do print, cálculo em centavos e texto para WhatsApp.

const MINIMO = 35000; // R$ 350,00 por boleto (entrada + documentação)
const OBRA = 18; // parcelas durante a obra
const TETO = 60; // total máximo de parcelas mensais

export const PADRAO = { imovel: 210000, documentacao: 6000, sinal: 1000 };

export const PLANOS = {
  sinal60: { rotulo: 'Sinal de R$ 1.000 + até 60 parcelas', sinal: true, max: TETO },
  zero18: { rotulo: 'Sem sinal, em até 18 parcelas', sinal: false, max: OBRA },
  zero60: { rotulo: 'Sem sinal, em até 60 parcelas', sinal: false, max: TETO },
};

const cent = (v) => Math.round((Number(v) || 0) * 100);
export const brl = (centavos) =>
  (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function lerValor(txt) {
  if (typeof txt === 'number') return txt;
  const limpo = String(txt ?? '').replace(/[^\d.,-]/g, '');
  if (!limpo) return NaN;
  const semMilhar = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo.replace(/\.(?=\d{3}(\D|$))/g, '');
  return Number(semMilhar);
}

// ── Leitura do print (texto vindo do OCR ou colado do sistema) ──────────────
const semAcento = (s) => [...s.normalize('NFC')].map((c) => c.normalize('NFD')[0]).join('');
const DINHEIRO = /(\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\d+,\d{2})/;

function valorApos(plano, rotulo, janela = 90) {
  const m = rotulo.exec(plano);
  if (!m) return null;
  const trecho = plano.slice(m.index + m[0].length, m.index + m[0].length + janela);
  const d = DINHEIRO.exec(trecho);
  const nao = /nao\s+poss|n\/a|sem\s+subs/i.exec(trecho);
  if (nao && (!d || nao.index < d.index)) return 0;
  return d ? lerValor(d[1]) : null;
}

export function lerCampos(texto) {
  const original = String(texto ?? '').normalize('NFC');
  const plano = semAcento(original);
  const achados = {};
  const por = (chave, v) => { if (v !== null && Number.isFinite(v)) achados[chave] = v; };

  por('aprovado', valorApos(plano, /valor\s+(?:aprovado|financiado)|credito\s+caixa/i));
  por('prestacao', valorApos(plano, /valor\s+(?:da\s+)?prestacao|prestacao\s+(?:mensal|inicial)/i));
  por('subFederal', valorApos(plano, /valor\s+(?:do\s+)?subsidio/i));
  por('fgts', valorApos(plano, /valor\s+(?:do\s+)?fgts/i));
  por('subEstadual', valorApos(plano, /mt\s*-?\s*par/i));
  por('subMunicipal', valorApos(plano, /terreno/i));

  const prazo = /prazo[^\d\n]{0,40}(\d{2,3})\b/i.exec(plano);
  if (prazo) achados.prazo = Number(prazo[1]);
  const tabela = /tabela\s*:?\s*(price|sac)/i.exec(plano) || /\b(price|sac)\b/i.exec(plano);
  if (tabela) achados.tabela = tabela[1].toUpperCase();
  const nome = /(?:nome(?:\s+do\s+cliente|\s+completo)?|cliente|proponente)\s*:?\s*\n?\s*([A-Za-z][A-Za-z' ]{5,60})/i.exec(plano);
  if (nome) {
    const inicio = nome.index + nome[0].length - nome[1].length;
    const bruto = original.slice(inicio, inicio + nome[1].length).replace(/\s+/g, ' ').trim();
    if (bruto.split(' ').length >= 2 && !/cpf|valor|dados|data/i.test(semAcento(bruto))) {
      achados.nome = bruto.toLowerCase().replace(/(^|\s)(\S)/g, (_, e, l) => e + l.toUpperCase())
        .replace(/\s(De|Da|Do|Dos|Das|E)\s/g, (m) => m.toLowerCase());
    }
  }
  return achados;
}

// ── Cálculo ────────────────────────────────────────────────────────────────
export function distribuir(saldoCent, maximo) {
  if (saldoCent < 0) return { situacao: 'negativo' };
  if (saldoCent === 0) return { situacao: 'zero', quantidade: 0, grupos: [] };
  const n = Math.min(maximo, Math.floor(saldoCent / MINIMO));
  if (n === 0) return { situacao: 'abaixo', saldo: saldoCent };
  const base = Math.floor(saldoCent / n);
  const resto = saldoCent - base * n;
  return { situacao: 'ok', quantidade: n, base, resto, saldo: saldoCent, obra: Math.min(n, OBRA), depois: Math.max(0, n - OBRA) };
}

function descrever(p) {
  if (p.situacao === 'negativo') return 'Valores a revisar: o saldo da entrada ficou negativo. Condição a confirmar com o responsável comercial.';
  if (p.situacao === 'zero') return 'Sem saldo de entrada a parcelar.';
  if (p.situacao === 'abaixo') return `Saldo de R$ ${brl(p.saldo)}, inferior à parcela mínima de R$ 350,00. Forma de quitação a confirmar com o responsável comercial.`;
  let t = `${p.quantidade} parcela${p.quantidade > 1 ? 's' : ''} mensa${p.quantidade > 1 ? 'is' : 'l'} de R$ ${brl(p.base)}`;
  if (p.depois > 0) t += ` (${p.obra} durante a obra e ${p.depois} após)`;
  if (p.resto > 0) t += `\n  (ajuste de centavos: ${p.resto} da${p.resto > 1 ? 's' : ''} parcela${p.resto > 1 ? 's' : ''} de R$ ${brl(p.base + 1)})`;
  return t;
}

export function calcularFluxo(d) {
  const falta = [];
  if (!(d.aprovado > 0)) falta.push('valor aprovado pelo banco');
  if (!(d.imovel > 0)) falta.push('valor do imóvel');
  if (falta.length) return { ok: false, mensagem: `Informe ${falta.join(' e ')}.` };
  const imovel = cent(d.imovel);
  const aprovado = cent(d.aprovado);
  if (aprovado > imovel) return { ok: false, mensagem: 'O valor aprovado está maior que o valor do imóvel. Confira os números do print.' };

  const subFederal = cent(d.subFederal);
  const subEstadual = cent(d.subEstadual);
  const subMunicipal = cent(d.subMunicipal);
  const documentacao = cent(d.documentacao ?? PADRAO.documentacao);
  const valorSinal = cent(d.sinal ?? PADRAO.sinal);
  const entradaBruta = imovel - aprovado;
  const subsidios = subFederal + subEstadual + subMunicipal; // FGTS não entra: é informativo
  const entradaFinal = entradaBruta - subsidios;
  const totalEntrada = entradaFinal + documentacao;

  const escolhidos = d.plano === 'tres' ? ['zero18', 'zero60', 'sinal60'] : [PLANOS[d.plano] ? d.plano : 'sinal60'];
  const planos = escolhidos.map((id) => {
    const sinal = PLANOS[id].sinal ? Math.min(valorSinal, Math.max(totalEntrada, 0)) : 0;
    const parcelas = entradaFinal < 0 ? { situacao: 'negativo' } : distribuir(totalEntrada - sinal, PLANOS[id].max);
    return { id, sinal, parcelas, descricao: descrever(parcelas) };
  });
  const pendente = planos.some((p) => ['negativo', 'abaixo'].includes(p.parcelas.situacao));

  const r = {
    ok: true, nome: (d.nome || '').trim(), imovel, aprovado, subFederal, subEstadual, subMunicipal, subsidios,
    entradaBruta, entradaFinal, documentacao, totalEntrada, fgts: cent(d.fgts), prestacao: cent(d.prestacao),
    prazo: d.prazo || null, tabela: d.tabela || '', planos, pendente, fiador: !!d.fiador,
  };
  r.texto = textoFluxo(r);
  r.resumo = [
    ['Valor aprovado pelo banco', aprovado], ['Total de subsídios', subsidios],
    ['Total da entrada', totalEntrada], ['Entrada após subsídios', entradaFinal], ['Documentação e taxas', documentacao],
    ...(r.prestacao ? [['Parcela do financiamento', r.prestacao]] : []),
    ...(planos.length === 1 && planos[0].parcelas.situacao === 'ok' ? [['Parcela da entrada', planos[0].parcelas.base]] : []),
  ];
  return r;
}

export function textoFluxo(r) {
  const primeiro = r.nome ? r.nome.split(/\s+/)[0] : '';
  const L = [];
  L.push('🏡 *CONDIÇÃO DE PAGAMENTO APROVADA – ÁGUAS DO CERRADO* ✅', '');
  L.push(`Oi${primeiro ? `, ${primeiro}` : ''}! Tudo bem? 😊`);
  L.push('Sua condição de compra no *Residencial Águas do Cerrado* já está *APROVADA*. Segue o resumo:', '');
  L.push(`💰 *Valor do imóvel:* R$ ${brl(r.imovel)}`);
  L.push(`💰 *Valor aprovado pelo banco:* R$ ${brl(r.aprovado)}`, '');
  L.push('🎁 *Benefícios concedidos:*');
  L.push(`• Subsídio federal: R$ ${brl(r.subFederal)}`);
  L.push(`• Subsídio estadual MT PAR: R$ ${brl(r.subEstadual)}`);
  L.push(`• Subsídio municipal (terreno): R$ ${brl(r.subMunicipal)}`);
  L.push(`➡️ *Total de subsídios:* R$ ${brl(r.subsidios)}`, '');
  L.push('📊 *Resumo da entrada:*');
  L.push(`• Entrada bruta: R$ ${brl(r.entradaBruta)}`);
  L.push(`• Entrada final após subsídios: R$ ${brl(r.entradaFinal)}`);
  L.push(`• Documentação e taxas: R$ ${brl(r.documentacao)}`);
  L.push(`➡️ *Total da entrada:* R$ ${brl(r.totalEntrada)}`, '');
  if (r.planos.length === 1) {
    const p = r.planos[0];
    L.push('🧾 *Forma de pagamento da entrada:*');
    if (p.sinal > 0) L.push(`• Sinal: R$ ${brl(p.sinal)}`);
    L.push(`• ${p.descricao}`, '');
  } else {
    L.push('🧾 *Opções para pagar a entrada:*');
    r.planos.forEach((p, i) => {
      L.push(`*Opção ${i + 1}* – ${PLANOS[p.id].rotulo.replace('R$ 1.000', `R$ ${brl(p.sinal || 100000)}`)}:`);
      L.push(`• ${p.descricao}`);
    });
    L.push('');
  }
  L.push('📌 *Condições da entrada (boleto ou PIX):*');
  L.push('• Até *18 parcelas* durante a obra e até *42* após, no máximo 60 mensais');
  if (r.fiador) {
    L.push('• Até 18 parcelas: sem fiador e sem juros');
    L.push('• Acima de 18 parcelas: com fiador, com correção pelo *INCC + 1%* após a 18ª');
  }
  L.push('');
  L.push('🏦 *Financiamento pela Caixa:*');
  L.push(`• Valor financiado: R$ ${brl(r.aprovado)}`);
  if (r.prestacao) L.push(`• Parcela mensal: R$ ${brl(r.prestacao)}`);
  if (r.prazo) L.push(`• Quantidade de parcelas: ${r.prazo}`);
  if (r.tabela) L.push(`• Tabela: ${r.tabela}`);
  if (r.fgts > 0) L.push(`• FGTS informado: R$ ${brl(r.fgts)}`);
  L.push('');
  if (r.pendente) {
    L.push('⚠️ Antes de avançar, precisamos confirmar a forma de pagamento da entrada com o responsável comercial.');
  } else {
    L.push('✅ O próximo passo é *a escolha da unidade*, conforme a disponibilidade do condomínio, e a assinatura da documentação.');
    L.push('Me avise para avançarmos e garantir o seu apartamento 🏠✨');
  }
  return L.join('\n');
}

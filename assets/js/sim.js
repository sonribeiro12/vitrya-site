// Motor de simulação Vitrya. Funções puras, sem rede: tudo é calculado no aparelho.
// Fonte das regras: skill simulador-vitrya (perfis de dez/2026). São referências
// comerciais, não regras bancárias vigentes: todo resultado é uma ESTIMATIVA.

const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const ceil2 = (x) => Math.ceil(r2(x * 100) - 1e-9) / 100;
const interp = (x, x1, y1, x2, y2) => y1 + ((x - x1) * (y2 - y1)) / (x2 - x1);

// Interpola entre âncoras adjacentes; fora do intervalo, mantém a âncora da ponta.
function curva(x, pts) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) return interp(x, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
  }
  return pts[pts.length - 1][1];
}

export const brl = (v) =>
  v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Aceita "3.400,50", "3400", "R$ 3.400" e devolve número (ou NaN).
export function lerValor(txt) {
  if (typeof txt === 'number') return txt;
  let s = String(txt ?? '').replace(/[^\d.,]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return Number(s);
}

export function idadeEm(nascISO, hoje = new Date()) {
  const [a, m, d] = nascISO.split('-').map(Number);
  let anos = hoje.getFullYear() - a;
  let meses = hoje.getMonth() + 1 - m;
  if (hoje.getDate() < d) meses -= 1;
  if (meses < 0) { anos -= 1; meses += 12; }
  return { anos, meses, exata: anos + meses / 12 };
}

const recusa = (mensagem) => ({ ok: false, mensagem });
const AVISO = '⚠ *Estimativa.* Valores sujeitos à análise de crédito da Caixa e às condições vigentes.';

/* ───────────── Águas do Cerrado ───────────── */
// Subsídio municipal do terreno (Lucas do Rio Verde), por renda bruta familiar.
// Tabela informada pelo Anderson em 13/12/2026. A 4ª faixa (R$ 4.400,01 a R$ 6.000,00)
// veio sem valor: enquanto não for confirmado, a mensagem cita a faixa sem número.
// Retorna { valor } (valor pode ser null) ou null quando a renda passa de R$ 6.000.
export function subsidioMunicipal(renda) {
  if (!(renda > 0) || renda > 6000) return null;
  if (renda <= 2000) return { valor: 10000 };
  if (renda <= 3500) return { valor: 7500 };
  if (renda <= 4400) return { valor: 5000 };
  return { valor: null };
}

export function aguas({ nome, idade, renda }) {
  if (!(renda > 0)) return recusa('Informe a renda bruta familiar.');
  if (renda > 9600)
    return recusa('Com renda acima de R$ 9.600 o Águas do Cerrado não se aplica. Simule o Parque Primavera ou o São Miguel.');
  const faixa = renda <= 3200 ? 1 : renda <= 5000 ? 2 : 3;
  const subFed = renda > 5000 ? 0 : Math.max(0, r2(curva(renda, [[2300, 7506], [2850, 2529], [5000, 0]])));
  const bruta = r2(curva(renda, [[2300, 72656.62], [2850, 42000]]));
  const subEst = { 1: 25000, 2: 20000, 3: 10000 }[faixa];
  const real = Math.max(0, r2(bruta - subFed - subEst));
  const sinal = Math.min(1000, real);
  const restante = r2(real - sinal);
  let qtd = 0, parc = 0;
  if (restante > 0) {
    const maxPorMin = Math.floor(restante / 350);
    if (maxPorMin < 1) { qtd = 1; parc = restante; }
    else {
      qtd = Math.min(59, maxPorMin);
      parc = restante / qtd;
      while (qtd > 1 && r2(parc) < 350) { qtd -= 1; parc = restante / qtd; }
    }
  }
  parc = r2(parc);
  const parcFin = r2(curva(renda, [[2300, 676.57], [2850, 824.26], [3500, 902.07], [4200, 1069.17], [5000, 1206.17]]));
  const mun = subsidioMunicipal(renda);
  const avisos = [];
  if (renda < 1500) avisos.push('Renda abaixo de R$ 1.500: vale compor renda com outra pessoa para melhorar a condição.');

  const linhas = [
    `Perfeito, ${nome}! Pelo seu perfil, você se encaixa no *Minha Casa Minha Vida – Faixa ${faixa}* no *Águas do Cerrado*.`,
    '',
    '*SIMULAÇÃO – ÁGUAS DO CERRADO (MCMV)*',
    '',
    `👤 *Nome:* ${nome}`,
    `📅 *Idade:* ${idade} anos`,
    `💰 *Renda familiar:* R$ ${brl(renda)}`,
    '',
    '🏠 *Valor do apartamento:* R$ 210.000,00',
    `💸 *Entrada bruta:* R$ ${brl(bruta)}`,
    '',
    '📉 *Descontos na entrada:*',
    subFed > 0 ? `👉 *Subsídio federal (aprox.):* R$ ${brl(subFed)}` : null,
    `👉 *Subsídio estadual (MT PAR):* R$ ${brl(subEst)}`,
    '',
    `💎 *Entrada real:* R$ ${brl(real)}`,
    '',
    '🧾 *Entrada:*',
    `💰 *Sinal:* R$ ${brl(sinal)}`,
    qtd > 0 ? `📌 *Restante:* ${qtd}x de aprox. *R$ ${brl(parc)}* (mín. R$ 350)` : null,
    '',
    '🏦 *Financiamento Caixa:*',
    `💸 *1ª parcela estimada:* R$ ${brl(parcFin)} *(ref. Caixa; pode variar)*`,
    '',
    ...(mun ? [
      '🏛️ *Subsídio municipal do terreno (não considerado aqui):*',
      mun.valor
        ? `Pela sua renda, você pode ganhar até *R$ ${brl(mun.valor)}* da Prefeitura. O valor depende da renda e de comprovar *5 anos de moradia em Lucas do Rio Verde*, sujeito à validação.`
        : 'Pela sua renda, você pode ter direito ao subsídio da Prefeitura (valor a confirmar). Depende de comprovar *5 anos de moradia em Lucas do Rio Verde*, sujeito à validação.',
      '',
    ] : []),
    AVISO,
    '📲 Quer que eu adiante sua *análise de crédito* para travar essas condições e ver a melhor unidade pra você?',
  ];
  return {
    ok: true, empreendimento: 'Águas do Cerrado', programa: `Minha Casa Minha Vida – Faixa ${faixa}`,
    entradaFinal: real, sinal, qtd, parcela: parc, parcFin, avisos, subMunicipal: mun ? mun.valor : 0,
    resumo: [
      ['Entrada após subsídios', real],
      ['Sinal', sinal],
      [qtd > 0 ? `Restante em ${qtd}x de` : 'Restante', parc],
      ['1ª parcela do financiamento', parcFin],
    ],
    texto: linhas.filter((l) => l !== null).join('\n'),
  };
}

/* ───────────── Parque Primavera ───────────── */
export function primavera({ nome, renda, primeiro, fgts = 0, avista = 0, sinalDesejado = null }) {
  if (!(renda > 0)) return recusa('Informe a renda bruta familiar.');
  if (primeiro !== true && primeiro !== false) return recusa('Informe se é o primeiro imóvel.');
  if (renda < 5000)
    return recusa('O Parque Primavera parte de renda familiar de R$ 5.000. Vale compor renda com outra pessoa ou simular o Águas do Cerrado.');
  const prog = !primeiro ? 'SBPE' : renda <= 9600 ? 'F3' : renda <= 13000 ? 'F4' : 'SBPE';
  const programa = { F3: 'Minha Casa Minha Vida – Faixa 3', F4: 'Minha Casa Minha Vida – Faixa 4', SBPE: 'SBPE' }[prog];
  const CRED = 20286.23;
  const eb = prog === 'F3'
    ? Math.max(60000, r2(curva(renda, [[5000, 93899.66], [5250, 83272.7], [5600, 68197.37], [6000, 60000]])))
    : 60000;
  const subEst = prog === 'F3' ? 10000 : 0;
  const real = Math.max(0, r2(eb - CRED - subEst));
  const fgtsUsado = Math.min(Math.max(0, fgts || 0), real);
  const avistaUsado = Math.min(Math.max(0, avista || 0), r2(real - fgtsUsado));
  const final = Math.max(0, r2(real - fgtsUsado - avistaUsado));
  const regra10 = final > 60000;
  let sinal = regra10 ? r2(final * 0.1) : 500;
  if (sinalDesejado !== null && sinalDesejado >= 0) sinal = sinalDesejado;
  sinal = Math.min(sinal, final);
  const restante = r2(final - sinal);
  const qtd = restante > 0 ? 48 : 0;
  const parc = qtd ? r2(restante / 48) : 0;
  const parcFin = prog === 'F3'
    ? r2(curva(renda, [[5000, 1480.81], [5250, 1555.81], [5600, 1660.81], [6000, 1717.91]]))
    : prog === 'F4' ? 2135.43 : 2328.63;
  const temExtra = fgtsUsado > 0 || avistaUsado > 0;

  const linhas = [
    `Perfeito, ${nome}! Pelo seu perfil, você se encaixa no *${programa}* no *Parque Primavera*.`,
    '',
    '🏡 *SUA CONDIÇÃO HOJE (estimativa)*',
    '',
    '🏡 *Avaliação Caixa:* R$ 300.000,00',
    '💰 *Valor de venda:* R$ 279.713,77',
    '',
    `💸 *Entrada bruta (Caixa):* R$ ${brl(eb)}`,
    '',
    '📉 *Abatimentos na entrada:*',
    '👉 *Crédito de avaliação (300k → 279.713,77):* R$ 20.286,23',
    subEst > 0 ? `👉 *Subsídio estadual (MT PAR):* R$ ${brl(subEst)}` : null,
    '',
    `💎 *Entrada real após abatimentos:* R$ ${brl(real)}`,
    temExtra ? '' : null,
    fgtsUsado > 0 ? `✅ *FGTS considerado:* R$ ${brl(fgtsUsado)}` : null,
    avistaUsado > 0 ? `✅ *À vista considerado:* R$ ${brl(avistaUsado)}` : null,
    temExtra ? `➡️ *Entrada final a pagar:* R$ ${brl(final)}` : null,
    '',
    '🧾 *Pagamento da entrada:*',
    `💰 *Sinal:* R$ ${brl(sinal)}`,
    qtd ? `📌 *Restante:* ${qtd}x de *R$ ${brl(parc)}*` : null,
    regra10 ? '' : null,
    regra10 ? '📌 *Regra do sinal:* entrada final acima de R$ 60.000 → sinal mínimo de *10% da entrada*.' : null,
    '',
    '🏦 *Financiamento Caixa:*',
    `💸 *1ª parcela estimada:* R$ ${brl(parcFin)} *(referência Caixa; pode variar)*`,
    final > 0 ? '' : null,
    final > 0 ? `Hoje você consegue garantir sua unidade com R$ ${brl(sinal)} de sinal e organizar o restante da entrada até a entrega.` : null,
    '',
    AVISO,
    '📲 Quer que eu já adiante sua *análise de crédito*?',
  ];
  return {
    ok: true, empreendimento: 'Parque Primavera', programa, entradaFinal: final, sinal, qtd, parcela: parc, parcFin, avisos: [],
    resumo: [
      ['Entrada a pagar', final],
      ['Sinal', sinal],
      [qtd ? 'Restante em 48x de' : 'Restante', parc],
      ['1ª parcela do financiamento', parcFin],
    ],
    texto: linhas.filter((l) => l !== null).join('\n'),
  };
}

/* ───────────── São Miguel Residence ───────────── */
// [renda, prazo (meses), entrada Caixa, 1ª parcela]
const SM = {
  FGTS: {
    A: [[6500, 420, 79391.19, 1927.61], [7500, 420, 70000, 1992.78], [8500, 420, 70000, 2000.06]],
    B: [[6500, 312, 116581.89, 1927.61], [8000, 310, 70000, 2306.58]],
    C: [[6500, 238, 140126.88, 1927.61], [8000, 202, 120109.81, 2376.24]],
  },
  CM: {
    A: [[9500, 420, 70000, 2479.89], [10500, 420, 70000, 2479.89], [12000, 420, 70000, 2479.89]],
    B: [[11000, 310, 70000, 2756.62]],
    C: [[11000, 190, 76853.24, 3272.95]],
  },
  SBPE: { A: [[13000, 360, 70000, 2686.77]] },
};
const SM_NOME = { FGTS: 'Minha Casa Minha Vida', CM: 'Minha Casa Minha Vida – Classe Média', SBPE: 'SBPE' };
const SM_JUROS = { FGTS: 7.66, CM: 10.0, SBPE: 10.74 }; // nominais a.a. (perfil do São Miguel)
const SM_FORA = '⚠️ Renda fora das faixas de referência do São Miguel: valores aproximados pelo ponto mais próximo, de forma conservadora. Confirmar na simulação da Caixa.';
const fatorPrice = (jurosAno, n) => { const i = jurosAno / 1200; return (1 - (1 + i) ** -n) / i; };

// Fora das âncoras (perfil, regra 7, passo 5): parte do ponto mais próximo e mantém o mesmo
// comprometimento de renda e os mesmos encargos dele; o valor financiado sai da tabela Price
// na taxa do programa. Assim a parcela cai com a renda e a entrada sobe, nunca o contrário.
function smAproximar(renda, juros, base, jurosBase = juros, prazo = base[1], teto = 280000, valor = 350000) {
  const [rb, nb, eb, pb] = base;
  const encargos = pb - (350000 - eb) / fatorPrice(jurosBase, nb);
  let parcela = (pb / rb) * renda;
  let fin = Math.floor(fatorPrice(juros, prazo) * (parcela - encargos) * 100) / 100;
  if (fin >= teto) { fin = teto; parcela = teto / fatorPrice(juros, prazo) + encargos; }
  return { prazo, fin, entrada: r2(valor - fin), parcela: ceil2(parcela) };
}

export function saoMiguel({ nome, nascimento, renda, primeiro, fgts = 0, avista = 0, sinalDesejado = null, hoje = new Date() }) {
  if (!nascimento) return recusa('Informe a data de nascimento do comprador mais velho.');
  if (!(renda > 0)) return recusa('Informe a renda bruta familiar.');
  if (primeiro !== true && primeiro !== false) return recusa('Informe se é o primeiro imóvel.');
  const id = idadeEm(nascimento, hoje);
  if (!(id.anos >= 18) || id.anos > 110) return recusa('Confira a data de nascimento. O comprador precisa ter 18 anos ou mais.');
  const prog = !primeiro || renda > 13000 ? 'SBPE' : renda < 9600 ? 'FGTS' : 'CM';
  const faixa = id.anos <= 45 ? 'A' : id.anos <= 57 ? 'B' : 'C';
  let pts = SM[prog][faixa];
  let est;
  if (!pts) {
    // SBPE só tem âncora até 45 anos: usa o prazo e os encargos da Classe Média da mesma faixa
    // etária (o ponto mais próximo para a idade), na taxa do SBPE, que é maior.
    const base = SM.CM[faixa][0];
    est = { ...smAproximar(renda, SM_JUROS.SBPE, base, SM_JUROS.CM), fora: true };
  } else if (renda < pts[0][0]) {
    est = { ...smAproximar(renda, SM_JUROS[prog], pts[0]), fora: true };
  } else {
    const col = (i) => curva(renda, pts.map((p) => [p[0], p[i]]));
    est = { prazo: Math.floor(col(1) + 1e-9), entrada: ceil2(col(2)), parcela: ceil2(col(3)), fora: false };
    est.fin = r2(350000 - est.entrada);
  }
  // Prazo pela idade (regra do Anderson, 24/12/2026): a partir dos 45 anos o prazo diminui
  // para o financiamento terminar antes dos 80 anos, sem travar. A parcela fica no mesmo
  // comprometimento de renda; com prazo menor, o valor financiado cai e a entrada sobe.
  const jurosProg = SM_JUROS[prog];
  const prazoMax = Math.ceil((80 - id.exata) * 12 - 1e-9) - 1;
  if (prazoMax < 12) return recusa('Pela idade informada, o prazo do financiamento fica curto demais para a referência. É necessária uma simulação atual da Caixa.');
  if (est.prazo > prazoMax) {
    const encargos = est.parcela - est.fin / fatorPrice(jurosProg, est.prazo);
    const fin = Math.min(280000, Math.floor(fatorPrice(jurosProg, prazoMax) * (est.parcela - encargos) * 100) / 100);
    est = { ...est, prazo: prazoMax, fin, entrada: r2(350000 - fin), idade: true };
  }
  if (!(est.fin > 0)) return recusa('Pela referência do São Miguel, essa renda não alcança financiamento para o imóvel. É necessária uma simulação atual da Caixa.');
  const prazo = est.prazo;
  let entrada = Math.max(70000, ceil2(est.entrada));
  let fin = Math.floor(Math.min(est.fin, 350000 - entrada) * 100) / 100;
  if (fin > 280000) { fin = 280000; entrada = 70000; }
  const parcFin = est.parcela;
  const fgtsUsado = Math.min(Math.max(0, fgts || 0), entrada);
  const avistaUsado = Math.min(Math.max(0, avista || 0), r2(entrada - fgtsUsado));
  const final = Math.max(0, r2(entrada - fgtsUsado - avistaUsado));
  let sinal = sinalDesejado !== null && sinalDesejado >= 0 ? sinalDesejado : 10000;
  sinal = Math.min(sinal, final);
  const restante = r2(final - sinal);
  const qtd = restante > 0 ? 48 : 0;
  const parc = qtd ? r2(restante / 48) : 0;
  const temExtra = fgtsUsado > 0 || avistaUsado > 0;

  const linhas = [
    `Perfeito, ${nome}! Pelo seu perfil, a simulação fica assim no *SÃO MIGUEL RESIDENCE*:`,
    '',
    '*SIMULAÇÃO – SÃO MIGUEL RESIDENCE (estimativa)*',
    '',
    `👤 *Nome:* ${nome}`,
    `📅 *Idade:* ${id.anos} anos`,
    `💰 *Renda familiar:* R$ ${brl(renda)}`,
    `🏠 *Primeiro imóvel:* ${primeiro ? 'Sim' : 'Não'}`,
    '',
    '🏡 *Valor do imóvel:* R$ 350.000,00',
    `📌 *Programa estimado:* ${SM_NOME[prog]}`,
    '',
    `💸 *Entrada estimada pela Caixa:* R$ ${brl(entrada)}`,
    temExtra ? '' : null,
    fgtsUsado > 0 ? `✅ *FGTS considerado:* R$ ${brl(fgtsUsado)}` : null,
    avistaUsado > 0 ? `✅ *Valor à vista considerado:* R$ ${brl(avistaUsado)}` : null,
    temExtra ? `➡️ *Entrada final a pagar:* R$ ${brl(final)}` : null,
    '',
    '🧾 *Forma de pagamento da entrada:*',
    `💰 *Sinal:* R$ ${brl(sinal)}`,
    qtd ? `📌 *Restante:* ${qtd}x de *R$ ${brl(parc)}*` : null,
    '',
    '🏦 *Financiamento Caixa (referência):*',
    `💰 *Valor financiado:* R$ ${brl(fin)}`,
    `💸 *1ª parcela estimada:* R$ ${brl(parcFin)} *(referência CAIXA; pode variar na análise final)*`,
    '',
    est.idade ? `📆 *Prazo ajustado pela idade:* ${prazo} meses (o financiamento termina antes dos 80 anos).` : null,
    est.fora ? SM_FORA : null,
    AVISO,
    '📲 Se quiser, eu posso ajustar agora considerando *FGTS* ou uma *entrada maior* para te mostrar a melhor condição.',
  ];
  return {
    ok: true, empreendimento: 'São Miguel Residence', programa: SM_NOME[prog], prazo, financiado: fin,
    entradaFinal: final, sinal, qtd, parcela: parc, parcFin, avisos: [est.idade ? `Prazo ajustado pela idade: ${prazo} meses.` : null, est.fora ? SM_FORA.replace('⚠️ ', '') : null].filter(Boolean),
    resumo: [
      ['Entrada a pagar', final],
      ['Sinal', sinal],
      [qtd ? 'Restante em 48x de' : 'Restante', parc],
      ['1ª parcela do financiamento', parcFin],
    ],
    texto: linhas.filter((l) => l !== null).join('\n'),
  };
}

/* ───────────── Residencial Santo Ângelo (Sorriso) ───────────── */
// [renda, subsídio federal, financiamento, 1ª prestação]
const SA = {
  F1: { mt: 25000, nome: 'Faixa 1', pts: [[2000, 11665, 94865.44, 458.13], [2500, 5738, 115827.42, 573.63], [3000, 2326, 131536.08, 694.78], [3200, 0, 140880.01, 741.23]] },
  F2: { mt: 20000, nome: 'Faixa 2', pts: [[3201, 0, 136498.22, 741.06], [3500, 0, 150028.43, 810.45], [4000, 0, 162444.58, 926.65], [4500, 0, 164301.27, 1047.08], [5000, 0, 180000, 1143.21]] },
  F3: { mt: 10000, nome: 'Faixa 3', pts: [[5001, 0, 163337.58, 1174.38], [5500, 0, 180000, 1289.99], [9600, 0, 180000, 1289.99]] },
  F4: { mt: 8000, nome: 'Classe Média', pts: [[9601, 0, 180000, 1603.14], [13000, 0, 180000, 1603.14]] },
};

export function santoAngelo({ nome, idade, renda }) {
  if (!(renda > 0)) return recusa('Informe a renda bruta familiar.');
  if (renda < 2000) return recusa('O Santo Ângelo parte de renda familiar de R$ 2.000. Vale compor renda com outra pessoa.');
  if (renda > 13000) return recusa('Renda acima de R$ 13.000 pede análise individual. Fale com a Vitrya.');
  const f = SA[renda <= 3200 ? 'F1' : renda <= 5000 ? 'F2' : renda <= 9600 ? 'F3' : 'F4'];
  const col = (i) => curva(renda, f.pts.map((p) => [p[0], p[i]]));
  const fed = r2(col(1));
  const fin = r2(col(2));
  const prest = r2(col(3));
  const entradaCaixa = r2(225000 - fin - fed);
  const real = Math.max(0, r2(entradaCaixa - f.mt));
  const sinal = Math.min(real, Math.max(1500, r2(real - 30000)));
  const saldo = Math.min(30000, Math.max(0, r2(real - sinal)));
  const p24 = r2(saldo / 24);
  const total = Math.min(60, Math.max(24, Math.floor(saldo / 350)));
  const base = r2(saldo / total);
  const pre = Math.min(24, total);
  const pos = total - pre;

  const linhas = [
    `Perfeito, ${nome}! Pela sua renda, você se enquadra no *Minha Casa Minha Vida — ${f.nome}* para o *Residencial Santo Ângelo*, em Sorriso.`,
    '',
    '*SIMULAÇÃO — RESIDENCIAL SANTO ÂNGELO*',
    '',
    `👤 *Nome:* ${nome}`,
    `📅 *Idade:* ${idade} anos`,
    `💰 *Renda familiar:* R$ ${brl(renda)}`,
    '',
    '🏠 *Valor da casa:* R$ 225.000,00',
    `🏦 *Financiamento Caixa:* R$ ${brl(fin)}`,
    `💸 *Entrada calculada pela Caixa:* R$ ${brl(entradaCaixa)}`,
    '',
    '📉 *Subsídios considerados:*',
    fed > 0 ? `👉 *Federal (aprox.):* R$ ${brl(fed)}` : null,
    `👉 *Estadual (MT PAR):* R$ ${brl(f.mt)}`,
    '',
    `💎 *Entrada real após o MT PAR:* R$ ${brl(real)}`,
    '',
    '*ENTRADA COM A PACAEMBU*',
    `💰 *Sinal:* R$ ${brl(sinal)}`,
    saldo > 0 ? `📌 *Saldo parcelável:* R$ ${brl(saldo)}` : null,
    saldo > 0 ? '' : null,
    saldo > 0 ? (pos > 0 ? '*Opção 1 — Pré-obra*' : '*Parcelamento — Pré-obra*') : null,
    saldo > 0 ? `• 24x de *R$ ${brl(p24)}*, sem juros e sem correção.` : null,
    saldo > 0 && pos > 0 ? '' : null,
    saldo > 0 && pos > 0 ? '*Opção 2 — Estendida*' : null,
    saldo > 0 && pos > 0 ? `• ${pre}x de valor-base *R$ ${brl(base)}*, sem juros e sem correção;` : null,
    saldo > 0 && pos > 0 ? `• ${pos}x de valor-base *R$ ${brl(base)}*, atualizadas pelo INCC.` : null,
    '',
    '🏦 *Financiamento Caixa — PRICE/TR*',
    `💸 *1ª parcela estimada:* R$ ${brl(prest)} *(pode variar)*`,
    Number(idade) !== 25 ? '' : null,
    Number(idade) !== 25 ? '📌 A Caixa pode ajustar prazo, seguros e prestação conforme a idade e o perfil dos participantes.' : null,
    '',
    '⚠ *Simulação comercial aproximada (estimativa).* Valores sujeitos à análise oficial da Caixa e às condições vigentes da Pacaembu.',
    '',
    '📲 Quer que eu adiante sua *análise de crédito* para travar essas condições e ver a melhor unidade pra você?',
  ];
  return {
    ok: true, empreendimento: 'Residencial Santo Ângelo', programa: `Minha Casa Minha Vida — ${f.nome}`,
    federal: fed, financiado: fin, entradaCaixa, entradaFinal: real, sinal, saldo, p24, total, pre, pos, base, parcFin: prest,
    qtd: saldo > 0 ? 24 : 0, parcela: p24, avisos: [],
    resumo: [
      ['Entrada após o MT PAR', real],
      ['Sinal', sinal],
      [saldo > 0 ? 'Saldo em 24x de' : 'Saldo', p24],
      ['1ª parcela do financiamento', prest],
    ],
    texto: linhas.filter((l) => l !== null).join('\n'),
  };
}

/* ───────────── Residencial Europa II ───────────── */
// Menor preço de cada planta na tabela da construtora enviada aos corretores em 10/11/2026.
export const EU_TABELA = '10/11/2026';
export const EU_PLANTAS = {
  t2: { nome: 'Tipo 2, 2 quartos, 58,59 m²', valor: 364000 },
  t1: { nome: 'Tipo 1, 2 quartos, 61,32 m²', valor: 380640 },
  t3: { nome: 'Tipo 3, 1 quarto adaptado (PCD), 50,88 m²', valor: 332800 },
};
// Não há simulações da Caixa deste empreendimento para calibrar. O cálculo usa a tabela Price com
// as taxas, o comprometimento de renda e os encargos do perfil do São Miguel, e financia até 80%.
// A forma de parcelar a entrada ainda não foi informada pela construtora: mostramos só o total.
export function europa({ nome, nascimento, renda, primeiro, planta = 't2', fgts = 0, avista = 0, hoje = new Date() }) {
  if (!nascimento) return recusa('Informe a data de nascimento do comprador mais velho.');
  if (!(renda > 0)) return recusa('Informe a renda bruta familiar.');
  if (primeiro !== true && primeiro !== false) return recusa('Informe se é o primeiro imóvel.');
  const id = idadeEm(nascimento, hoje);
  if (!(id.anos >= 18) || id.anos > 110) return recusa('Confira a data de nascimento. O comprador precisa ter 18 anos ou mais.');
  if (primeiro && renda <= 5000) return recusa('Com renda até R$ 5.000 o valor do Europa II passa do limite do Minha Casa Minha Vida para essa faixa. Simule o Águas do Cerrado.');
  const pl = EU_PLANTAS[planta] || EU_PLANTAS.t2;
  const prog = !primeiro || renda > 13000 ? 'SBPE' : renda <= 9600 ? 'FGTS' : 'CM';
  const faixa = id.anos <= 45 ? 'A' : id.anos <= 57 ? 'B' : 'C';
  const teto = r2(pl.valor * 0.8);
  const prazoMax = Math.ceil((80 - id.exata) * 12 - 1e-9) - 1;
  if (prazoMax < 12) return recusa('Pela idade informada, o prazo do financiamento fica curto demais para a referência. É necessária uma simulação atual da Caixa.');
  const cheio = prog === 'SBPE' ? 360 : 420;
  const prazo = Math.min(cheio, prazoMax);
  const propria = SM[prog][faixa];
  const base = (propria || SM.CM[faixa])[0];
  const est = smAproximar(renda, SM_JUROS[prog], base, propria ? SM_JUROS[prog] : SM_JUROS.CM, prazo, teto, pl.valor);
  if (!(est.fin > 0)) return recusa('Pela referência, essa renda não alcança financiamento para este imóvel. É necessária uma simulação atual da Caixa.');
  const fgtsUsado = Math.min(Math.max(0, fgts || 0), est.entrada);
  const avistaUsado = Math.min(Math.max(0, avista || 0), r2(est.entrada - fgtsUsado));
  const final = Math.max(0, r2(est.entrada - fgtsUsado - avistaUsado));
  const temExtra = fgtsUsado > 0 || avistaUsado > 0;
  const curto = prazo < cheio;
  const linhas = [
    `Perfeito, ${nome}! Pelo seu perfil, a simulação fica assim no *RESIDENCIAL EUROPA II*:`,
    '',
    '*SIMULAÇÃO – RESIDENCIAL EUROPA II (estimativa)*',
    '',
    `👤 *Nome:* ${nome}`,
    `📅 *Idade:* ${id.anos} anos`,
    `💰 *Renda familiar:* R$ ${brl(renda)}`,
    `🏠 *Primeiro imóvel:* ${primeiro ? 'Sim' : 'Não'}`,
    '',
    `📐 *Planta:* ${pl.nome}`,
    `🏡 *Valor a partir de:* R$ ${brl(pl.valor)} (tabela de ${EU_TABELA}; muda conforme o andar)`,
    `📌 *Programa estimado:* ${SM_NOME[prog]}`,
    '',
    `💸 *Entrada estimada:* R$ ${brl(est.entrada)}`,
    temExtra ? '' : null,
    fgtsUsado > 0 ? `✅ *FGTS considerado:* R$ ${brl(fgtsUsado)}` : null,
    avistaUsado > 0 ? `✅ *Valor à vista considerado:* R$ ${brl(avistaUsado)}` : null,
    temExtra ? `➡️ *Entrada final a pagar:* R$ ${brl(final)}` : null,
    final > 0 ? '🧾 *Forma de pagamento da entrada:* a combinar com a construtora' : null,
    '',
    '🏦 *Financiamento Caixa (referência):*',
    `💰 *Valor financiado:* R$ ${brl(est.fin)}`,
    `📆 *Prazo:* ${prazo} meses${curto ? ' (ajustado pela idade)' : ''}`,
    `💸 *1ª parcela estimada:* R$ ${brl(est.parcela)} *(pode variar na análise final)*`,
    '',
    AVISO,
    '📲 Se quiser, eu posso ajustar agora considerando *FGTS* ou uma *entrada maior* para te mostrar a melhor condição.',
  ];
  return {
    ok: true, empreendimento: 'Residencial Europa II', programa: SM_NOME[prog], valor: pl.valor, prazo, financiado: est.fin,
    entradaFinal: final, parcFin: est.parcela, avisos: [curto ? `Prazo ajustado pela idade: ${prazo} meses.` : null].filter(Boolean),
    resumo: [
      ['Entrada a pagar', final],
      ['1ª parcela do financiamento', est.parcela],
      ['Valor financiado', est.fin],
      ['Valor do imóvel a partir de', pl.valor],
    ],
    texto: linhas.filter((l) => l !== null).join('\n'),
  };
}

export const EMPREENDIMENTOS = {
  aguas: { nome: 'Águas do Cerrado', calc: aguas, campos: ['idade'] },
  primavera: { nome: 'Parque Primavera', calc: primavera, campos: ['idade', 'primeiro', 'extras', 'sinal'] },
  saomiguel: { nome: 'São Miguel Residence', calc: saoMiguel, campos: ['nascimento', 'primeiro', 'extras', 'sinal'] },
  europa: { nome: 'Residencial Europa II', calc: europa, campos: ['nascimento', 'primeiro', 'planta', 'extras'] },
  santoangelo: { nome: 'Residencial Santo Ângelo', calc: santoAngelo, campos: ['idade'] },
};

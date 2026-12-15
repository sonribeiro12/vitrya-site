// Cadastro Ilha: formato do bloco na ordem do sistema e dados do MO.
// Módulo puro (sem DOM) para poder ser testado.

/** Seções e campos na ordem do pré-cadastro. `chave` nula = campo sempre vazio (decisão do correspondente). */
export const SECOES = [
  ['🟦 1) DADOS DA PESSOA FÍSICA', [
    ['CPF:*', 'cpf'], ['NOME:*', 'nome'], ['GÊNERO:*', 'genero'], ['DATA NASCIMENTO:*', 'dataNascimento'],
    ['ESTADO CIVIL:*', 'estadoCivil'], ['NATURALIDADE:*', 'naturalidade'], ['POSSUI DEPENDENTES?:*', 'possuiDependentes'],
    ['RENDA MENSAL BRUTA:*', 'rendaBruta'],
  ]],
  ['🟧 2) DOCUMENTOS', [
    ['RG:*', 'rg'], ['ÓRGÃO EMISSOR:*', 'orgaoEmissor'], ['DATA EMISSÃO RG:*', 'dataEmissaoRg'],
    ['CNH (Nº REGISTRO):*', 'cnhRegistro'], ['DATA 1ª CNH:*', 'dataPrimeiraCnh'], ['VALIDADE CNH:*', 'validadeCnh'],
    ['DATA EMISSÃO CNH:*', 'dataEmissaoCnh'],
  ]],
  ['🟨 3) FILIAÇÃO', [['FILIAÇÃO 1:*', 'filiacao1'], ['FILIAÇÃO 2:*', 'filiacao2']]],
  ['🟫 4) ENDEREÇO', [
    ['CEP:*', 'cep'], ['LOGRADOURO:*', 'tipoLogradouro'], ['ENDEREÇO:*', 'endereco'], ['BAIRRO:*', 'bairro'],
    ['NÚMERO:*', 'numero'], ['COMPLEMENTO:', 'complemento'], ['ESTADO:*', 'uf'], ['CIDADE:*', 'cidade'], ['PAÍS:*', 'pais'],
  ]],
  ['🟪 5) OUTRAS INFORMAÇÕES', [
    ['Nº PIS:', 'pis'], ['BENEFICIÁRIO FINAL:', null], ['ORIGEM DOS RECURSOS:', 'origemRecursos'],
    ['DIREITO SUBSÍDIO MUNICIPAL:', null], ['VALOR SUBSÍDIO MUNICIPAL:', null], ['EVIDÊNCIA 5+ ANOS:', 'evidenciaResidencia'],
  ]],
  ['🟦 6) CONTATO', [['E-MAIL:*', 'email'], ['TELEFONE 1:*', 'telefone1'], ['TELEFONE 2:', 'telefone2']]],
  ['🟫 7) DADOS PROFISSIONAIS', [['EMPRESA:*', 'empresa'], ['DATA ADMISSÃO:*', 'dataAdmissao'], ['PROFISSÃO:*', 'profissao'], ['CARGO:*', 'cargo']]],
  ['🟫 8) DADOS PATRIMONIAIS', [['POSSUI BENS?:*', 'possuiBens'], ['DECLARAÇÃO DE PATRIMÔNIO:', 'declaracaoPatrimonio']]],
  ['🟫 9) DADOS BANCÁRIOS', [['OBSERVAÇÕES:', 'observacoes']]],
];

const valor = (p, chave) => (chave === 'pais' ? 'BRASIL' : chave ? String(p?.[chave] ?? '').replace(/`/g, '').trim() : '');

/** Texto do bloco completo de um proponente, com cada valor entre crases. */
export function blocoTexto(p) {
  const linhas = [];
  for (const [titulo, campos] of SECOES) {
    linhas.push(titulo);
    for (const [rotulo, chave] of campos) linhas.push(`${rotulo} \`${valor(p, chave)}\``);
    linhas.push('');
  }
  for (const dep of p?.dependentes ?? []) {
    linhas.push('🟧 10) DEPENDENTE', `CPF DEPENDENTE:* \`${valor(dep, 'cpf')}\``, `NOME DEPENDENTE:* \`${valor(dep, 'nome')}\``, '');
  }
  return linhas.join('\n').trimEnd();
}

export function cpfValido(cpf) {
  const d = String(cpf ?? '').replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i += 1) soma += Number(d[i]) * (n + 1 - i);
    const resto = (soma * 10) % 11;
    if (Number(d[n]) !== (resto === 10 ? 0 : resto)) return false;
  }
  return true;
}

export const cpfPontuado = (cpf) => String(cpf ?? '').replace(/\D/g, '').replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');

const MESES = 'JANEIRO FEVEREIRO MARÇO ABRIL MAIO JUNHO JULHO AGOSTO SETEMBRO OUTUBRO NOVEMBRO DEZEMBRO'.split(' ');

/** Data da autorização no fuso de Cuiabá, como vai no MO. */
export function dataMO(agora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cuiaba', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora).split('-');
  return { dia: partes[2], mes: MESES[Number(partes[1]) - 1], ano: partes[0] };
}

export const MOS = {
  sinop: { arquivo: '/assets/mo/mo-sinop.pdf', rotulo: 'Sinop', cca: '6694007', agencia: '0854' },
  lucas: { arquivo: '/assets/mo/mo-lucas.pdf', rotulo: 'Lucas do Rio Verde', cca: '77286-0', agencia: '3383' },
};

/** Posições (pontos, origem no topo) dos campos nas duas matrizes, que têm a mesma diagramação. */
export const MO_LAYOUT = {
  altura: 841.89, tamanho: 12, larguraNome: 322,
  linhas: [288.16, 305.16], xNome: 60.3, xCpf: 393.5,
  data: { y: 310.56, xDia: 329.5, xMes: 385.7, xAno: 499.2 },
};

/**
 * Confere quem assina o MO. Devolve { pessoas } ou { erro }.
 * Um ou dois proponentes, com nome e CPF válidos e diferentes.
 */
export function pessoasMO(proponentes) {
  const pessoas = (proponentes ?? []).map((p) => ({ nome: String(p?.nome ?? '').toUpperCase().replace(/\s+/g, ' ').trim(), cpf: String(p?.cpf ?? '').replace(/\D/g, '') }));
  if (pessoas.length < 1 || pessoas.length > 2) return { erro: 'O MO aceita um ou dois proponentes.' };
  for (const pessoa of pessoas) {
    if (!pessoa.nome) return { erro: 'Falta o nome completo de um proponente.' };
    if (!cpfValido(pessoa.cpf)) return { erro: `CPF de ${pessoa.nome} ausente ou inválido. Confira no documento.` };
    if (pessoa.nome.length > 50) return { erro: `O nome de ${pessoa.nome} não cabe no campo do MO. Gere este MO pelo modelo em Word.` };
  }
  if (pessoas.length === 2 && pessoas[0].cpf === pessoas[1].cpf) return { erro: 'Os dois proponentes estão com o mesmo CPF.' };
  return { pessoas };
}

export function nomeArquivoMO(cidade, nome) {
  const limpo = String(nome).normalize('NFKD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `MO_${cidade === 'sinop' ? 'SINOP' : 'LUCAS_DO_RIO_VERDE'}_${limpo}.pdf`;
}

export const LIMITES = { arquivos: 12, bytes: 15 * 1024 * 1024, ladoImagem: 2200 };
export const TIPOS = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

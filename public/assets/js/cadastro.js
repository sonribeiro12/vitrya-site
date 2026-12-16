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

/**
 * Posições (pontos, origem no topo) dos campos em cada matriz. Na Ilha a matriz já traz
 * ",", "de" e "de" na linha da data; nas outras duas a linha está vazia e vai completa.
 */
const ILHA = { altura: 841.89, tamanho: 12, larguraNome: 322, linhas: [288.16, 305.16], xNome: 60.3, xCpf: 393.5, data: { y: 310.56, xDia: 329.5, xMes: 385.7, xAno: 499.2 } };
const LOCAL = 'LUCAS DO RIO VERDE - MT';
export const MOS = {
  lucas: { arquivo: '/assets/mo/mo-lucas.pdf', rotulo: 'Lucas do Rio Verde', empreendimento: 'Águas do Cerrado', cca: '77286-0', agencia: '3383', prefixo: 'LUCAS_DO_RIO_VERDE', layout: ILHA },
  sinop: { arquivo: '/assets/mo/mo-sinop.pdf', rotulo: 'Sinop', empreendimento: 'Águas do Cerrado', cca: '6694007', agencia: '0854', prefixo: 'SINOP', layout: ILHA },
  primavera: { arquivo: '/assets/mo/mo-parque-primavera.pdf', rotulo: 'Parque Primavera', empreendimento: 'Parque Primavera', cca: '76271-7', agencia: '3383', prefixo: 'PARQUE_PRIMAVERA', comCpf: true,
    layout: { altura: 841.89, tamanho: 12, larguraNome: 322, linhas: [286.8, 304.1], xNome: 64.1, xCpf: 394.1, data: { y: 186.6, xDia: 319.5, xMes: 369, xAno: 482.5, completa: true } } },
  saomiguel: { arquivo: '/assets/mo/mo-sao-miguel.pdf', rotulo: 'São Miguel', empreendimento: 'São Miguel Residence', cca: '000193038', agencia: '3383', prefixo: 'SAO_MIGUEL', comCpf: true,
    layout: { altura: 842.04, tamanho: 12, larguraNome: 322, linhas: [313.7, 331.2], xNome: 64, xCpf: 394, data: { y: 337.6, xDia: 319.5, xMes: 369, xAno: 482.5, completa: true, local: [56.6, LOCAL] } } },
};
export const MOS_ILHA = ['sinop', 'lucas'];

/** Textos a escrever em cada página: [página, texto, x, y a partir do topo]. */
export function textosMO(chave, pessoas, data = dataMO()) {
  const L = MOS[chave].layout, d = L.data;
  const itens = pessoas.flatMap((p, n) => [[0, p.nome, L.xNome, L.linhas[n]], [0, cpfPontuado(p.cpf), L.xCpf, L.linhas[n]]]);
  if (d.local) itens.push([1, d.local[1], d.local[0], d.y]);
  itens.push([1, d.completa ? `, ${data.dia}` : data.dia, d.xDia, d.y], [1, d.completa ? `de ${data.mes}` : data.mes, d.xMes, d.y], [1, d.completa ? `de ${data.ano}` : data.ano, d.xAno, d.y]);
  return itens;
}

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

export function nomeArquivoMO(chave, nome, cpf = '') {
  const limpo = String(nome).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const { prefixo, comCpf } = MOS[chave];
  return `MO_${prefixo}_${limpo}${comCpf && cpf ? `_${String(cpf).replace(/\D/g, '')}` : ''}.pdf`;
}

export const LIMITES = { arquivos: 12, bytes: 15 * 1024 * 1024, ladoImagem: 2200 };
export const TIPOS = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

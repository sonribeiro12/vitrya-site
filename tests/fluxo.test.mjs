import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularFluxo, distribuir, lerCampos, lerValor } from '../public/assets/js/fluxo.js';

const base = { imovel: 210000, aprovado: 150000, subFederal: 20000, subEstadual: 10000, subMunicipal: 7500, documentacao: 6000, plano: 'sinal60' };

test('Modelo B: entrada = imóvel − aprovado − subsídios; FGTS não abate', () => {
  const r = calcularFluxo({ ...base, fgts: 5000 });
  assert.equal(r.entradaBruta, 6000000);
  assert.equal(r.subsidios, 3750000);
  assert.equal(r.entradaFinal, 2250000);
  assert.equal(r.totalEntrada, 2850000);
  const p = r.planos[0];
  assert.equal(p.sinal, 100000);
  assert.equal(p.parcelas.quantidade, 60);
  assert.equal(p.sinal + p.parcelas.base * p.parcelas.quantidade + p.parcelas.resto, r.totalEntrada);
});

test('parcelas nunca abaixo de R$ 350 e soma exata', () => {
  for (const saldo of [35000, 69999, 1234567, 2750001, 2099900]) {
    const p = distribuir(saldo, 60);
    assert.ok(p.base >= 35000, `base ${p.base}`);
    assert.equal(p.base * p.quantidade + p.resto, saldo);
    assert.ok(p.quantidade <= 60);
  }
  assert.equal(distribuir(1000000, 60).quantidade, 28);
});

test('saldo zero, abaixo do mínimo e negativo não geram parcela', () => {
  assert.equal(distribuir(0, 60).situacao, 'zero');
  assert.equal(distribuir(20000, 60).situacao, 'abaixo');
  const r = calcularFluxo({ ...base, aprovado: 200000 });
  assert.equal(r.planos[0].parcelas.situacao, 'negativo');
  assert.ok(r.pendente);
  assert.match(r.texto, /confirmar a forma de pagamento/);
});

test('três opções: sem sinal em 18, sem sinal em 60 e com sinal', () => {
  const r = calcularFluxo({ ...base, plano: 'tres' });
  assert.deepEqual(r.planos.map((p) => p.id), ['zero18', 'zero60', 'sinal60']);
  assert.equal(r.planos[0].parcelas.quantidade, 18);
  assert.equal(r.planos[0].sinal, 0);
  for (const p of r.planos) assert.equal(p.sinal + p.parcelas.base * p.parcelas.quantidade + p.parcelas.resto, r.totalEntrada);
  assert.match(r.texto, /Opção 3/);
});

test('texto não usa termos de simulação e traz o nome', () => {
  const r = calcularFluxo({ ...base, nome: 'Maria Souza', prestacao: 890.5, prazo: 420, tabela: 'PRICE' });
  assert.match(r.texto, /Oi, Maria!/);
  assert.match(r.texto, /R\$ 890,50/);
  assert.doesNotMatch(r.texto, /pré-aprovad|sujeito à análise|estimativa/i);
});

test('recusa dados incoerentes', () => {
  assert.equal(calcularFluxo({ imovel: 210000 }).ok, false);
  assert.equal(calcularFluxo({ imovel: 210000, aprovado: 250000 }).ok, false);
});

test('lê os campos do texto do print', () => {
  const texto = `Dados do Pré-cadastro
Nome: MARIA APARECIDA DE SOUZA
Valor Aprovado: R$ 151.234,56   Valor Prestação: R$ 912,33
Prazo de financiamento: 420 meses   Tabela: PRICE
Valor Subsídio R$ 18.500,00
Valor do FGTS: R$ 3.210,00
Total (aprovado + subsídio + FGTS): R$ 172.944,56
Campos adicionais
MT PAR: 10.000,00
TERRENO: NÃO POSSUI`;
  const c = lerCampos(texto);
  assert.equal(c.aprovado, 151234.56);
  assert.equal(c.prestacao, 912.33);
  assert.equal(c.prazo, 420);
  assert.equal(c.tabela, 'PRICE');
  assert.equal(c.subFederal, 18500);
  assert.equal(c.fgts, 3210);
  assert.equal(c.subEstadual, 10000);
  assert.equal(c.subMunicipal, 0);
  assert.equal(c.nome, 'Maria Aparecida de Souza');
});

test('lerValor entende formatos brasileiros', () => {
  assert.equal(lerValor('R$ 151.234,56'), 151234.56);
  assert.equal(lerValor('7500'), 7500);
  assert.equal(lerValor('10.000'), 10000);
});

test('print em grade: valor é o que está abaixo do rótulo, na mesma coluna', async () => {
  const { lerPalavras } = await import('../public/assets/js/fluxo.js');
  const W = (text, x0, y0) => text.split(' ').reduce((acc, t) => {
    const x = acc.x; acc.x += t.length * 11 + 6; acc.ws.push({ text: t, x0: x, y0, x1: x + t.length * 11, y1: y0 + 18 }); return acc;
  }, { x: x0, ws: [] }).ws;
  const palavras = [
    ...W('Corretor', 43, 116), ...W('Imobiliária', 590, 116), ...W('Valor Avaliação', 1137, 116), ...W('Valor Aprovado', 1684, 116),
    ...W('Salviano iMóveis Ltda', 43, 141), ...W('A. DOS REIS RIBEIRO LTDA', 590, 141), ...W('R$ 210.000,00', 1137, 141), ...W('R$ 168.000,00', 1684, 141),
    ...W('Valor Subsídio', 43, 186), ...W('Valor do FGTS', 590, 186), ...W('Total', 1137, 186), ...W('Prazo', 1684, 186),
    ...W('R$ 4.057,00', 43, 211), ...W('R$ 0,00', 590, 211), ...W('R$ 172.057,00 (aprovado + subsídio + FGTS)', 1137, 211),
    ...W('Tabela', 43, 256), ...W('Prazo de financiamento', 590, 256), ...W('Valor Prestação', 1137, 256), ...W('Carta Crédito', 1684, 256),
    ...W('PRICE', 43, 281), ...W('409 meses MT-PAR (R$20 MIL)', 590, 281), ...W('R$ 910,84', 1137, 281),
    ...W('Saldo devedor', 43, 326), ...W('Renda mensal bruta', 590, 326), ...W('Renda familiar bruta', 1137, 326),
    ...W('R$ 0,00', 43, 351), ...W('R$ 3.187,26', 590, 351), ...W('R$ 3.188,37', 1137, 351),
    ...W('5 anos de moradia', 13, 694), ...W('MT PAR', 211, 694), ...W('TERRENO', 380, 694), ...W('CCI', 558, 694),
    ...W('SIM', 32, 738), ...W('R$25.000,00', 229, 738), ...W('R$7.500,00', 398, 738),
    ...W('NOME:', 64, 900), ...W('MARGARIDA JOSE DOS SANTOS OLIVEIRA', 64, 930), ...W('ESTADO CIVIL:', 64, 990),
  ];
  const c = lerPalavras(palavras);
  assert.equal(c.aprovado, 168000);
  assert.equal(c.subFederal, 4057);
  assert.equal(c.fgts, 0);
  assert.equal(c.prestacao, 910.84);
  assert.equal(c.prazo, 409);
  assert.equal(c.tabela, 'PRICE');
  assert.equal(c.subEstadual, 25000);
  assert.equal(c.subMunicipal, 7500);
  assert.equal(c.avaliacao, 210000);
  assert.equal(c.renda, 3188.37);
  assert.equal(c.mtParNoSistema, 25000);
  assert.equal(c.nome, 'Margarida Jose dos Santos Oliveira');
});

test('texto lido em linha não pega o valor da coluna vizinha', () => {
  const c = lerCampos('Corretor Imobiliária Valor Avaliação Valor Aprovado\nSalviano A. DOS REIS R$ 210.000,00 R$ 168.000,00');
  assert.equal(c.aprovado, undefined);
});

test('MT PAR segue a faixa de renda, não o campo do sistema', async () => {
  const { mtParPorRenda } = await import('../public/assets/js/fluxo.js');
  assert.deepEqual([3200, 3200.01, 5000, 5000.01, 9600, 9600.01, 13000].map((r) => mtParPorRenda(r).valor), [25000, 20000, 20000, 10000, 10000, 8000, 8000]);
  assert.equal(mtParPorRenda(13000.01), null);
  const c = lerCampos('Valor Aprovado: R$ 150.000,00\nRenda familiar bruta: R$ 4.100,00\nMT PAR: R$ 25.000,00');
  assert.equal(c.subEstadual, 20000);
  assert.equal(c.mtParNoSistema, 25000);
});

test('grade: rótulo sem letra descendente ainda acha o valor abaixo', async () => {
  const { lerPalavras } = await import('../public/assets/js/fluxo.js');
  const w = (text, x0, y0, x1, y1) => ({ text, x0, y0, x1, y1 });
  const r = lerPalavras([
    w('Valor', 143, 359, 189, 374), w('Avaliação', 195, 358, 285, 378), w('Valor', 561, 359, 608, 374), w('Aprovado', 614, 359, 704, 378),
    w('Valor', 980, 359, 1026, 374), w('Subsídio', 1033, 358, 1113, 374), w('Valor', 1398, 359, 1445, 374), w('do', 1451, 359, 1474, 374), w('FGTS', 1482, 359, 1534, 374),
    w('R$', 164, 411, 199, 437), w('210.000,00', 207, 413, 348, 439), w('R$', 582, 411, 617, 437), w('165.000,00', 627, 413, 767, 438),
    w('R$', 1001, 411, 1036, 437), w('5.200,00', 1044, 413, 1154, 438), w('R$', 1419, 411, 1454, 437), w('0,00', 1462, 413, 1517, 438),
  ]);
  assert.equal(r.aprovado, 165000);
  assert.equal(r.subFederal, 5200);
  assert.equal(r.fgts, 0);
  assert.equal(r.avaliacao, 210000);
});

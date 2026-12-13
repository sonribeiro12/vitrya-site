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

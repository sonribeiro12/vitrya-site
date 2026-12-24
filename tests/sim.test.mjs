import test from 'node:test';
import assert from 'node:assert/strict';
import { aguas, primavera, saoMiguel, santoAngelo, europa, EU_PLANTAS, lerValor } from '../public/assets/js/sim.js';

const perto = (a, b, tol = 0.011) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);
// sinal + parcelas uniformes = entrada final (tolerância: meio centavo por parcela)
const fecha = (r) => perto(r.sinal + r.qtd * r.parcela, r.entradaFinal, 0.005 * r.qtd + 0.011);

test('lerValor', () => {
  assert.equal(lerValor('3.400,50'), 3400.5);
  assert.equal(lerValor('R$ 3.400'), 3400);
  assert.equal(lerValor('6000'), 6000);
});

test('Águas do Cerrado — âncoras', () => {
  let r = aguas({ nome: 'João', idade: 31, renda: 2300 });
  perto(r.entradaFinal, 72656.62 - 7506 - 25000); assert.equal(r.qtd, 59); perto(r.parcFin, 676.57); fecha(r);
  r = aguas({ nome: 'João', idade: 31, renda: 2850 });
  perto(r.entradaFinal, 42000 - 2529 - 25000); perto(r.parcFin, 824.26); fecha(r);
  assert.ok(r.parcela >= 350);
  r = aguas({ nome: 'João', idade: 31, renda: 3400 });
  assert.match(r.programa, /Faixa 2/); perto(r.parcFin, 824.26 + (550 * (902.07 - 824.26)) / 650, 0.01); fecha(r);
  r = aguas({ nome: 'João', idade: 31, renda: 6000 });
  perto(r.entradaFinal, 32000); perto(r.parcFin, 1206.17); assert.equal(r.qtd, 59); fecha(r);
  assert.equal(aguas({ nome: 'J', idade: 30, renda: 9700 }).ok, false);
  assert.match(r.texto, /Águas do Cerrado/); assert.match(r.texto, /Estimativa/);
});

test('Águas — parcela nunca abaixo de R$ 350', () => {
  for (let renda = 1500; renda <= 9600; renda += 37) {
    const r = aguas({ nome: 'T', idade: 30, renda });
    if (r.qtd > 1) assert.ok(r.parcela >= 350, `renda ${renda}: ${r.parcela}`);
    assert.ok(r.entradaFinal >= 0); fecha(r);
  }
});

test('Parque Primavera', () => {
  let r = primavera({ nome: 'Ana', renda: 6000, primeiro: true });
  perto(r.entradaFinal, 60000 - 20286.23 - 10000); perto(r.sinal, 500); perto(r.parcela, 29213.77 / 48); perto(r.parcFin, 1717.91); fecha(r);
  r = primavera({ nome: 'Ana', renda: 5000, primeiro: true });
  perto(r.entradaFinal, 63613.43); perto(r.sinal, 6361.34); assert.match(r.texto, /Regra do sinal/); fecha(r);
  r = primavera({ nome: 'Ana', renda: 11000, primeiro: true });
  assert.match(r.programa, /Faixa 4/); perto(r.entradaFinal, 39713.77); perto(r.parcFin, 2135.43);
  r = primavera({ nome: 'Ana', renda: 8000, primeiro: false });
  assert.equal(r.programa, 'SBPE'); perto(r.parcFin, 2328.63);
  r = primavera({ nome: 'Ana', renda: 6000, primeiro: true, fgts: 10000 });
  perto(r.entradaFinal, 19713.77); assert.match(r.texto, /FGTS considerado/); fecha(r);
  r = primavera({ nome: 'Ana', renda: 6000, primeiro: true, fgts: 99999 });
  assert.equal(r.entradaFinal, 0); assert.equal(r.qtd, 0); assert.equal(r.sinal, 0);
  assert.equal(primavera({ nome: 'Ana', renda: 4000, primeiro: true }).ok, false);
});

test('São Miguel', () => {
  const hoje = new Date(2026, 11, 13);
  let r = saoMiguel({ nome: 'Rui', nascimento: '1991-06-01', renda: 7500, primeiro: true, hoje });
  perto(r.entradaFinal, 70000); assert.equal(r.prazo, 420); perto(r.parcFin, 1992.78); perto(r.sinal, 10000); perto(r.parcela, 1250); fecha(r);
  r = saoMiguel({ nome: 'Rui', nascimento: '1991-06-01', renda: 7000, primeiro: true, hoje });
  perto(r.entradaFinal, 74695.6, 0.02); perto(r.financiado, 350000 - r.entradaFinal);
  r = saoMiguel({ nome: 'Rui', nascimento: '1991-06-01', renda: 10000, primeiro: true, hoje });
  assert.match(r.programa, /Classe Média/); perto(r.parcFin, 2479.89);
  r = saoMiguel({ nome: 'Rui', nascimento: '1991-06-01', renda: 15000, primeiro: true, hoje });
  assert.equal(r.programa, 'SBPE'); assert.equal(r.prazo, 360);
  r = saoMiguel({ nome: 'Rui', nascimento: '1976-06-01', renda: 8000, primeiro: true, hoje }); // 50 anos, faixa B
  assert.equal(r.prazo, 310); perto(r.parcFin, 2306.58);
  // a partir dos 45 anos o prazo diminui para terminar antes dos 80, sem travar
  r = saoMiguel({ nome: 'Rui', nascimento: '1981-06-01', renda: 7500, primeiro: true, hoje });
  assert.equal(r.ok, true); assert.ok(r.prazo < 420); assert.ok(45.5 + r.prazo / 12 < 80);
  assert.match(r.texto, /Prazo ajustado pela idade/); fecha(r);
  const r65 = saoMiguel({ nome: 'Rui', nascimento: '1961-06-01', renda: 7500, primeiro: true, hoje });
  assert.equal(r65.ok, true); assert.ok(r65.entradaFinal > r.entradaFinal); fecha(r65);
  assert.equal(saoMiguel({ nome: 'Rui', nascimento: '1947-06-01', renda: 7500, primeiro: true, hoje }).ok, false); // 79 anos
  // dentro das âncoras: sem aviso
  assert.equal(saoMiguel({ nome: 'Rui', nascimento: '1991-06-01', renda: 7000, primeiro: true, hoje }).avisos.length, 0);
  // abaixo de 6.500: ponto mais próximo, conservador (parcela cai, entrada sobe) e com aviso
  r = saoMiguel({ nome: 'Rui', nascimento: '1991-06-01', renda: 5000, primeiro: true, hoje });
  assert.equal(r.ok, true); assert.equal(r.avisos.length, 1); assert.match(r.texto, /fora das faixas/);
  assert.ok(r.parcFin < 1927.61 && r.entradaFinal > 79391.19); perto(r.financiado, 350000 - r.entradaFinal); fecha(r);
  // quem já tem imóvel vai para o SBPE em qualquer renda
  r = saoMiguel({ nome: 'Rui', nascimento: '1991-06-01', renda: 8000, primeiro: false, hoje });
  assert.equal(r.programa, 'SBPE'); assert.equal(r.ok, true); fecha(r);
  // SBPE acima de 45 anos: prazo da faixa B e taxa do SBPE (financia menos que a Classe Média)
  r = saoMiguel({ nome: 'Rui', nascimento: '1976-06-01', renda: 10000, primeiro: false, hoje });
  const cm = saoMiguel({ nome: 'Rui', nascimento: '1976-06-01', renda: 10000, primeiro: true, hoje });
  assert.equal(r.prazo, 310); assert.ok(r.financiado < cm.financiado); fecha(r);
  // quanto menor a renda, maior a entrada
  let antes = 0;
  for (const renda of [9000, 7000, 5000, 3500]) {
    const x = saoMiguel({ nome: 'Rui', nascimento: '1991-06-01', renda, primeiro: true, hoje });
    assert.ok(x.entradaFinal >= antes); antes = x.entradaFinal;
  }
});

test('Santo Ângelo — casos de teste do perfil', () => {
  let r = santoAngelo({ nome: 'Lia', idade: 25, renda: 2500 });
  perto(r.federal, 5738); perto(r.financiado, 115827.42); perto(r.entradaCaixa, 103434.58);
  perto(r.entradaFinal, 78434.58); perto(r.sinal, 48434.58); perto(r.saldo, 30000); perto(r.parcFin, 573.63);
  r = santoAngelo({ nome: 'Lia', idade: 25, renda: 4000 });
  perto(r.financiado, 162444.58); perto(r.entradaFinal, 42555.42); perto(r.sinal, 12555.42); perto(r.parcFin, 926.65);
  r = santoAngelo({ nome: 'Lia', idade: 25, renda: 5000 });
  perto(r.entradaFinal, 25000); perto(r.sinal, 1500); perto(r.saldo, 23500); perto(r.p24, 979.17);
  assert.equal(r.total, 60); assert.equal(r.pre, 24); assert.equal(r.pos, 36); perto(r.base, 391.67); perto(r.parcFin, 1143.21);
  r = santoAngelo({ nome: 'Lia', idade: 25, renda: 5000.01 });
  perto(r.financiado, 163337.58); perto(r.entradaFinal, 51662.42); perto(r.sinal, 21662.42); perto(r.parcFin, 1174.38);
  r = santoAngelo({ nome: 'Lia', idade: 25, renda: 6200 });
  perto(r.entradaFinal, 35000); perto(r.sinal, 5000); perto(r.saldo, 30000); perto(r.p24, 1250); perto(r.base, 500); perto(r.parcFin, 1289.99);
  r = santoAngelo({ nome: 'Lia', idade: 25, renda: 9600.01 });
  perto(r.entradaFinal, 37000); perto(r.sinal, 7000); perto(r.parcFin, 1603.14);
  assert.equal(santoAngelo({ nome: 'Lia', idade: 25, renda: 13000 }).ok, true);
  assert.equal(santoAngelo({ nome: 'Lia', idade: 25, renda: 1900 }).ok, false);
  assert.equal(santoAngelo({ nome: 'Lia', idade: 25, renda: 13001 }).ok, false);
});

test('Santo Ângelo — financiamento + federal + entrada = 225.000 em toda a faixa', () => {
  for (let renda = 2000; renda <= 13000; renda += 53) {
    const r = santoAngelo({ nome: 'T', idade: 30, renda });
    perto(r.financiado + r.federal + r.entradaCaixa, 225000);
    perto(r.sinal + r.saldo, r.entradaFinal);
    assert.ok(r.sinal >= 0 && r.saldo >= 0 && r.saldo <= 30000);
  }
});

test('Águas do Cerrado: subsídio municipal do terreno por faixa de renda', async () => {
  const { subsidioMunicipal, aguas } = await import('../public/assets/js/sim.js');
  const casos = [[1500, 10000], [2000, 10000], [2000.01, 7500], [3500, 7500], [3500.01, 5000], [4400, 5000], [4400.01, null], [6000, null]];
  for (const [renda, valor] of casos) assert.equal(subsidioMunicipal(renda).valor, valor, `renda ${renda}`);
  assert.equal(subsidioMunicipal(6000.01), null);
  const t = (renda) => aguas({ nome: 'Ana', idade: 30, renda }).texto;
  assert.match(t(3400), /até \*R\$ 7\.500,00\*/);
  assert.match(t(1900), /até \*R\$ 10\.000,00\*/);
  assert.match(t(5000), /valor a confirmar/);
  assert.doesNotMatch(t(7000), /municipal/);
  // o subsídio municipal não é abatido da entrada
  assert.equal(aguas({ nome: 'Ana', idade: 30, renda: 2850 }).entradaFinal, 42000 - 2529 - 25000);
});

test('Residencial Europa II', () => {
  const hoje = new Date(2026, 11, 24);
  const base = { nome: 'Rui', nascimento: '1991-06-01', primeiro: true, hoje };
  const fator = (j, n) => { const i = j / 1200; return (1 - (1 + i) ** -n) / i; };
  let r = europa({ ...base, renda: 8000 });
  assert.equal(r.programa, 'Minha Casa Minha Vida'); assert.equal(r.prazo, 420);
  perto(r.financiado, 291200); perto(r.entradaFinal, 72800); // 80% de 364.000
  assert.ok(r.parcFin > 291200 / fator(7.66, 420) && r.parcFin < 291200 / fator(7.66, 420) * 1.06);
  // toda planta, renda e idade: entrada + financiado = valor, teto de 80%, parcela dentro da renda
  for (const planta of Object.keys(EU_PLANTAS)) for (const renda of [5001, 6000, 7500, 9600, 9601, 13000, 13001, 25000]) for (const ano of [2000, 1985, 1975, 1965, 1955]) for (const primeiro of [true, false]) {
    const x = europa({ ...base, renda, planta, primeiro, nascimento: `${ano}-06-01` });
    assert.equal(x.ok, true, `${planta} ${renda} ${ano} ${primeiro}: ${x.mensagem}`);
    perto(x.financiado + x.entradaFinal, x.valor); assert.ok(x.financiado <= x.valor * 0.8 + 0.01);
    assert.ok(x.parcFin <= renda * 0.31, `${x.parcFin} para ${renda}`);
    assert.ok(2026.98 - (ano + 0.41) + x.prazo / 12 < 80.05);
  }
  assert.match(europa({ ...base, renda: 9601 }).programa, /Classe Média/);
  assert.equal(europa({ ...base, renda: 9600 }).programa, 'Minha Casa Minha Vida');
  assert.equal(europa({ ...base, renda: 8000, primeiro: false }).programa, 'SBPE');
  assert.equal(europa({ ...base, renda: 5000 }).ok, false);
  assert.equal(europa({ ...base, renda: 8000, nascimento: '' }).ok, false);
  r = europa({ ...base, renda: 8000, fgts: 20000, avista: 10000 }); perto(r.entradaFinal, 42800);
  assert.match(r.texto, /a combinar com a construtora/); assert.doesNotMatch(r.texto, /undefined|NaN/);
  let antes = Infinity;
  for (const renda of [5200, 6000, 7000, 8000]) { const x = europa({ ...base, renda }); assert.ok(x.entradaFinal <= antes); antes = x.entradaFinal; }
});

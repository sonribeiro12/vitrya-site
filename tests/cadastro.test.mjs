import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blocoTexto, cpfValido, cpfPontuado, dataMO, nomeArquivoMO, pessoasMO, SECOES } from '../public/assets/js/cadastro.js';

const p = { cpf: '52998224725', nome: 'MARIA TESTE DA SILVA', email: 'maria@exemplo.com', cidade: 'LUCAS DO RIO VERDE', dependentes: [{ cpf: '11144477735', nome: 'FILHO TESTE' }] };

test('bloco segue a ordem do sistema, com valores entre crases e linhas vazias mantidas', () => {
  const t = blocoTexto(p);
  assert.ok(t.startsWith('🟦 1) DADOS DA PESSOA FÍSICA\nCPF:* `52998224725`\nNOME:* `MARIA TESTE DA SILVA`'));
  assert.ok(t.includes('RG:* ``'));
  assert.ok(t.includes('PAÍS:* `BRASIL`'));
  assert.ok(t.includes('DIREITO SUBSÍDIO MUNICIPAL: ``\nVALOR SUBSÍDIO MUNICIPAL: ``'));
  assert.ok(t.endsWith('CPF DEPENDENTE:* `11144477735`\nNOME DEPENDENTE:* `FILHO TESTE`'));
  const ordem = ['1) DADOS DA PESSOA', '2) DOCUMENTOS', '3) FILIAÇÃO', '4) ENDEREÇO', '5) OUTRAS', '6) CONTATO', '7) DADOS PROFISSIONAIS', '8) DADOS PATRIMONIAIS', '9) DADOS BANCÁRIOS', '10) DEPENDENTE'].map((s) => t.indexOf(s));
  assert.deepEqual(ordem, [...ordem].sort((a, b) => a - b));
  assert.ok(ordem.every((i) => i >= 0));
});

test('toda chave do bloco existe uma única vez', () => {
  const chaves = SECOES.flatMap(([, campos]) => campos.map(([, c]) => c)).filter(Boolean);
  assert.equal(new Set(chaves).size, chaves.length);
});

test('CPF: dígitos verificadores e formatação', () => {
  assert.ok(cpfValido('529.982.247-25'));
  assert.ok(!cpfValido('52998224724'));
  assert.ok(!cpfValido('11111111111'));
  assert.equal(cpfPontuado('52998224725'), '529.982.247-25');
});

test('MO: um ou dois proponentes válidos e diferentes', () => {
  assert.deepEqual(pessoasMO([p]).pessoas, [{ nome: 'MARIA TESTE DA SILVA', cpf: '52998224725' }]);
  assert.match(pessoasMO([]).erro, /um ou dois/);
  assert.match(pessoasMO([{ nome: 'A', cpf: '123' }]).erro, /inválido/);
  assert.match(pessoasMO([p, { ...p }]).erro, /mesmo CPF/);
  assert.match(pessoasMO([{ nome: 'X'.repeat(51), cpf: p.cpf }]).erro, /não cabe/);
});

test('MO: data no fuso de Cuiabá e nome do arquivo', () => {
  assert.deepEqual(dataMO(new Date('2026-12-16T02:30:00Z')), { dia: '15', mes: 'DEZEMBRO', ano: '2026' });
  assert.equal(nomeArquivoMO('sinop', 'JOSÉ DA CONCEIÇÃO'), 'MO_SINOP_JOSE_DA_CONCEICAO.pdf');
  assert.equal(nomeArquivoMO('lucas', 'ANA'), 'MO_LUCAS_DO_RIO_VERDE_ANA.pdf');
});

test('página: botão do topo e formulário usam marcações diferentes', () => {
  const html = readFileSync(new URL('../public/cadastro-ilha/index.html', import.meta.url), 'utf8');
  assert.equal(html.match(/data-cadastro[\s>]/g).length, 1);
  assert.ok(html.includes('data-ir-cadastro'));
  assert.ok(html.includes('cadastro-app.js'));
  assert.ok(html.includes('name="robots" content="noindex"'));
  const fluxo = readFileSync(new URL('../public/fluxo-aguas-do-cerrado/index.html', import.meta.url), 'utf8');
  assert.equal(fluxo.match(/data-fluxo[\s>]/g).length, 1);
});

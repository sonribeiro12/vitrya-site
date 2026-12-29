import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
// Gera as páginas estáticas em public/. Sem dependências: `node scripts/build.mjs`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brl, calcularFluxo } from '../public/assets/js/fluxo.js';
import { MOS, MOS_ILHA } from '../public/assets/js/cadastro.js';

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
// Prefixo quando o site fica numa subpasta (ex.: BASE=/vitrya-site no endereço github.io). Vazio no domínio próprio.
const BASE = (process.env.BASE || '').replace(/\/$/, '');

// ── Dados do site: edite aqui ──────────────────────────────────────────────
const SITE = {
  url: 'https://vitryaimoveis.com',
  nome: 'Vitrya Imóveis',
  cidade: 'Lucas do Rio Verde',
  uf: 'MT',
  whatsapp: '5565992655583',
  whatsappExibido: '(65) 99265-5583',
  responsavel: 'Anderson Ribeiro',
  instagram: 'https://www.instagram.com/ribeiroimoveislrv/',
  creci: '', // preencher com o CRECI que deve aparecer no rodapé
  atualizado: '2026-12-13',
};

import { BLOCOS, FACES, face, modulo } from '../public/assets/js/cond4-dados.js';
import { EU_TABELA, EU_PLANTAS } from '../public/assets/js/sim.js';
import * as PPD from '../public/assets/js/pp-dados.js';
const PORTAL = 'https://vitryaimoveis.com.br/';
const EMP = [
  {
    id: 'aguas', slug: 'aguas-do-cerrado', nome: 'Águas do Cerrado', local: 'Lucas do Rio Verde',
    chamada: 'Apartamentos pelo Minha Casa Minha Vida para sair do aluguel.',
    resumo: 'Apartamentos da Construtora Ilha em um bairro planejado, com vias internas, paisagismo e áreas de convivência.',
    fatos: [['Tipo', 'Apartamento'], ['Valor de referência', 'R$ 210.000,00'], ['Renda familiar', 'Até R$ 9.600'], ['Programa', 'Minha Casa Minha Vida, Faixas 1, 2 e 3'], ['Entrada', 'Sinal de R$ 1.000 e restante em até 59 parcelas'], ['Construtora', 'Ilha']],
    pontos: ['Subsídio estadual MT PAR abatido na entrada, conforme a faixa', 'Subsídio federal estimado para rendas até R$ 5.000', 'Parcelas da entrada a partir de R$ 350'],
    cartao: ['Valor de referência R$ 210 mil', 'Renda familiar até R$ 9.600'],
    img: 'aguas-do-cerrado', img2: 'aguas-2',
  },
  {
    id: 'primavera', slug: 'parque-primavera', nome: 'Parque Primavera', local: 'Lucas do Rio Verde',
    chamada: 'Condomínio-clube com apartamentos de 2 quartos.',
    resumo: 'Condomínio fechado com piscinas adulto e infantil, espaço gourmet com churrasqueira e áreas de esporte e convivência.',
    fatos: [['Tipo', 'Apartamento de 2 quartos'], ['Avaliação Caixa', 'R$ 300.000,00'], ['Valor de venda', 'R$ 279.713,77'], ['Renda familiar', 'A partir de R$ 5.000'], ['Programa', 'Minha Casa Minha Vida Faixas 3 e 4, ou SBPE'], ['Entrada', 'Sinal e restante em 48 parcelas']],
    pontos: ['Crédito de avaliação de R$ 20.286,23 abatido na entrada', 'Subsídio estadual MT PAR na Faixa 3', 'Aceita FGTS e valor à vista para reduzir a entrada'],
    cartao: ['Venda por R$ 279.713,77', 'Renda familiar a partir de R$ 5.000'],
    img: 'parque-primavera', img2: 'primavera-2',
  },
  {
    id: 'saomiguel', slug: 'sao-miguel', nome: 'São Miguel Residence', local: 'Lucas do Rio Verde',
    chamada: 'Apartamentos com opções de suíte e sacada.',
    resumo: 'Arquitetura contemporânea, ambientes integrados, paisagismo e lazer para quem busca mais conforto.',
    fatos: [['Tipo', 'Apartamento com opções de suíte e sacada'], ['Valor de referência', 'R$ 350.000,00'], ['Renda familiar', 'Referência a partir de R$ 6.500'], ['Programa', 'Minha Casa Minha Vida, Classe Média ou SBPE'], ['Financiamento', 'Até 80% do valor, sistema PRICE/TR'], ['Entrada', 'Sinal e restante em 48 parcelas']],
    pontos: ['Entrada mínima de 20% do valor do imóvel', 'Prazo e parcela variam conforme a idade do comprador', 'Aceita FGTS e valor à vista para reduzir a entrada'],
    cartao: ['Valor de referência R$ 350 mil', 'Renda de referência a partir de R$ 6.500'],
    img: 'sao-miguel', img2: 'sao-miguel-2',
  },
  {
    id: 'europa', slug: 'residencial-europa', nome: 'Residencial Europa II', local: 'Lucas do Rio Verde',
    chamada: 'Apartamentos com elevador e piscina no Jardim Europa.',
    resumo: 'Seis blocos ao lado do Residencial Europa I, perto da Prefeitura e das avenidas Brasil e Dall Alba. Os apartamentos do térreo têm jardim privativo e o decorado está aberto para visita.',
    fatos: [['Plantas', '2 quartos com 61,32 m² ou 58,59 m², e 1 quarto adaptado (PCD) com 50,88 m²'], ['Valor', '2 quartos a partir de R$ 364.000,00'], ['Renda familiar', 'Acima de R$ 5.000'], ['Programa', 'Minha Casa Minha Vida Faixa 3 e Classe Média, ou SBPE'], ['Lazer', 'Piscina, beach tennis, playground e salão de festas'], ['Prédio', '6 blocos de 6 pavimentos, com elevador, portaria e vagas cobertas'], ['Construtora', 'BDR']],
    pontos: ['Financiamento de até 80% do valor do imóvel', 'Prazo e parcela variam conforme a idade do comprador', 'Aceita FGTS e valor à vista para reduzir a entrada', `Valores da tabela de ${EU_TABELA}, que mudam conforme o andar`],
    img: 'europa', img2: 'europa-2',
  },
];

const PERGUNTAS = [
  ['A simulação vale como aprovação de crédito?', 'Não. O resultado é uma estimativa comercial. A aprovação, os subsídios e os valores finais dependem da análise de crédito da Caixa e das condições vigentes de cada construtora.'],
  ['Quais dados eu preciso para simular?', 'Nome do cliente, idade ou data de nascimento e renda bruta familiar. No Parque Primavera, no São Miguel e no Europa II, também se é o primeiro imóvel. Não pedimos CPF nem documentos para simular.'],
  ['O site guarda os dados do meu cliente?', 'Não. O cálculo acontece no seu celular ou computador. Nada do que você digita no simulador é enviado ou armazenado pela Vitrya.'],
  ['Como envio a simulação para o cliente?', 'Toque em "Enviar no WhatsApp", escolha o contato e envie. Se preferir, copie o texto e cole onde quiser.'],
  ['Sou de outra imobiliária. Posso usar o simulador?', 'Pode. O simulador é aberto para corretores e imobiliárias. O site não pede nem guarda nome, telefone ou qualquer dado do seu cliente: o atendimento continua sendo seu.'],
];

const COND4 = '/aguas-do-cerrado/condominio-4/';
const PP = '/parque-primavera/maquete/';

// ── Menu principal ────────────────────────────────────────────────────────
const DESTAQUE = { aguas: '448 unidades liberadas para 2027', primavera: 'Condomínio-clube com 2 quartos', saomiguel: 'Suíte e sacada para viver bem', europa: 'Decorado aberto para visita' };
const FERRAMENTAS = [
  ['/aguas-do-cerrado/condominio-4/', 'Maquete do Condomínio 4', 'Mostre ao cliente o sol de cada apartamento', ''],
  ['/parque-primavera/maquete/', 'Maquete do Parque Primavera', 'Sol da manhã ou da tarde em cada apartamento', ''],
  ['/cadastro-ilha/', 'Cadastro Ilha', 'Lê os documentos e monta o pré-cadastro', ' data-ir-cadastro'],
  ['/gerar-mo/', 'Gerar MO', 'Autorização de pesquisa com nome e CPF', ''],
  ['/fluxo-aguas-do-cerrado/', 'Gerar fluxo', 'Condição de pagamento do cliente aprovado', ' data-ir-fluxo'],
  ['/fluxo-aguas-do-cerrado/tutoriais/', 'Tutoriais', 'Vídeos curtos de cada ferramenta', ''],
];
function menu() {
  const seta = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const destaques = EMP.map((e, i) => `<a class="mn-destaque${i ? '' : ' mn-principal'}" href="/${e.slug}/">
            <img src="/assets/img/${e.img}.webp" alt="" width="960" height="540" loading="lazy">
            <span class="mn-selo">${DESTAQUE[e.id]}</span>
            <strong>${e.nome}</strong><small>${e.chamada}</small>
          </a>`).join('\n          ');
  const ferramentas = FERRAMENTAS.map(([h, n, d, x]) => `<a href="${h}"${x}><strong>${n}</strong><small>${d}</small></a>`).join('\n          ');
  return `<button class="mn-abrir" type="button" data-menu-abrir aria-expanded="false" aria-controls="menu-principal"><span class="mn-hamb" aria-hidden="true"></span><span>Menu</span></button>
    <nav class="mn" id="menu-principal" aria-label="Principal" data-menu>
      <ul class="mn-lista">
        <li class="mn-item">
          <button type="button" class="mn-gatilho" data-sub aria-expanded="false" aria-controls="sub-emp">Empreendimentos ${seta}</button>
          <div class="mn-painel mn-largo" id="sub-emp">
          <p class="mn-titulo">Destaques em ${SITE.cidade}</p>
          <div class="mn-destaques">
          ${destaques}
          </div>
          <div class="mn-maquetes">
          <a class="mn-cond4" href="${COND4}"><strong>Condomínio 4 em 3D</strong><small>Veja os blocos, os apartamentos e a posição do sol</small></a>
          <a class="mn-cond4" href="${PP}"><strong>Parque Primavera em 3D</strong><small>Sol da manhã ou da tarde em cada apartamento</small></a>
          </div>
          </div>
        </li>
        <li><a href="/imoveis/">Imóveis</a></li>
        <li><a href="/quem-somos/">Quem somos</a></li>
        <li><a href="/#noticias">Notícias</a></li>
        <li><a href="/#parcerias">Parcerias</a></li>
      </ul>
      <div class="mn-acoes">
        <div class="mn-item">
          <button type="button" class="mn-gatilho mn-ferr" data-sub aria-expanded="false" aria-controls="sub-ferr">Ferramentas do corretor ${seta}</button>
          <div class="mn-painel mn-direita" id="sub-ferr">
          ${ferramentas}
          </div>
        </div>
        <a class="botao contorno pequeno" href="https://app.vitryaimoveis.com/" target="_blank" rel="noopener">Entrar no CRM</a>
        <a class="botao primario pequeno" href="/#empreendimentos">Simular</a>
      </div>
    </nav>`;
}

// ── Blocos ────────────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const zap = (texto) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(texto)}`;

function cabeca({ titulo, descricao, caminho, imagem = '/assets/img/og.jpg', jsonld = [] }) {
  const url = SITE.url + caminho;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0b428a">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${SITE.nome}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.url}${imagem}">
<meta name="twitter:card" content="summary_large_image">
<meta name="geo.region" content="BR-MT">
<meta name="geo.placename" content="${SITE.cidade}">
<link rel="icon" href="/favicon.png?v=3" type="image/png" sizes="48x48">
<link rel="icon" href="/favicon-96.png?v=3" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2">
<link rel="preload" href="/assets/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body>
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="topo">
  <div class="faixa">
    <a href="/" aria-label="${SITE.nome}, página inicial"><img src="/assets/img/vitrya-oficial.png" alt="${SITE.nome}" width="640" height="213"></a>
    ${menu()}
  </div>
</header>
<main id="conteudo">`;
}

function rodape() {
  return `</main>
<footer class="rodape">
  <div class="faixa">
    <div class="colunas">
      <div>
        <img src="/assets/img/vitrya-branco.png" alt="${SITE.nome}" width="640" height="229" loading="lazy">
        <p style="margin-top:10px">Imóveis e Minha Casa Minha Vida em ${SITE.cidade}, ${SITE.uf}.</p>
      </div>
      <div>
        <h3>Empreendimentos</h3>
        <ul>${EMP.map((e) => `<li><a href="/${e.slug}/">${e.nome}</a></li>`).join('')}<li><a href="/imoveis/">Imóveis para venda e aluguel</a></li></ul>
      </div>
      <div>
        <h3>Contato</h3>
        <ul>
          <li><a href="${zap('Olá, Anderson! Vim pelo site da Vitrya.')}" rel="noopener">WhatsApp ${SITE.whatsappExibido}</a></li>
          <li><a href="${SITE.instagram}" rel="noopener">Instagram @ribeiroimoveislrv</a></li>
          <li>${SITE.cidade}, ${SITE.uf}</li>
          <li><a href="${COND4}">Condomínio 4 em 3D</a></li>
          <li><a href="/fluxo-aguas-do-cerrado/">Gerar fluxo de pagamento</a></li>
          <li><a href="/cadastro-ilha/">Cadastro Ilha: ler documentos</a></li>
          <li><a href="/gerar-mo/">Gerar MO</a></li>
          <li><a href="/fluxo-aguas-do-cerrado/tutoriais/">Tutoriais em vídeo</a></li>
          <li><a href="/quem-somos/">Quem somos</a></li>
          <li><a href="/privacidade/">Privacidade</a></li>
        </ul>
      </div>
    </div>
    <p class="fino">As simulações deste site são estimativas comerciais e não representam aprovação de crédito. Valores, subsídios e prazos dependem da análise da Caixa e das condições vigentes de cada construtora. Imagens artísticas ilustrativas.${SITE.creci ? ` ${esc(SITE.creci)}.` : ''}</p>
  </div>
</footer>
<script type="module" src="/assets/js/menu.js"></script>
<script type="module" src="/assets/js/app.js"></script>
</body>
</html>
`;
}

function simulador(inicial, nivel = 'h2') {
  const e = EMP.find((x) => x.id === inicial);
  return `<form class="sim" id="simulador" data-simulador data-inicial="${inicial}" novalidate>
  <${nivel}>Simulador · ${e.nome}</${nivel}>
  <fieldset class="escolha" hidden>
    <legend>Empreendimento</legend>
    <label><input type="radio" name="emp" value="${e.id}" checked><span>${e.nome}</span></label>
  </fieldset>
  <div class="campos">
    <div class="campo largo">
      <label for="sim-nome">Nome do cliente</label>
      <input type="text" id="sim-nome" name="nome" autocomplete="off" maxlength="60">
    </div>
    <div class="campo" data-campo="idade">
      <label for="sim-idade">Idade</label>
      <input type="number" id="sim-idade" name="idade" inputmode="numeric" min="18" max="110">
    </div>
    <div class="campo" data-campo="nascimento" hidden>
      <label for="sim-nasc">Data de nascimento</label>
      <input type="date" id="sim-nasc" name="nascimento">
    </div>
    <div class="campo">
      <label for="sim-renda">Renda bruta familiar (R$)</label>
      <input type="text" id="sim-renda" name="renda" inputmode="decimal" autocomplete="off">
    </div>
    <div class="campo largo" data-campo="primeiro" hidden>
      <span class="rotulo" id="rot-primeiro">É o primeiro imóvel?</span>
      <div class="simnao" role="radiogroup" aria-labelledby="rot-primeiro">
        <label><input type="radio" name="primeiro" id="sim-primeiro-sim" value="sim"><span>Sim</span></label>
        <label><input type="radio" name="primeiro" id="sim-primeiro-nao" value="nao"><span>Não</span></label>
      </div>
    </div>
    ${inicial === 'europa' ? `<div class="campo largo" data-campo="planta">
      <span class="rotulo" id="rot-planta">Qual planta?</span>
      <div class="simnao plantas" role="radiogroup" aria-labelledby="rot-planta">
        ${[['t2', '2 quartos', '58,59 m²'], ['t1', '2 quartos', '61,32 m²'], ['t3', '1 quarto PCD', '50,88 m²']].map(([k, a, b], i) => `<label><input type="radio" name="planta" value="${k}"${i ? '' : ' checked'}><span>${a}<small>${b}<br>desde R$&nbsp;${(EU_PLANTAS[k].valor / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}&nbsp;mil</small></span></label>`).join('\n        ')}
      </div>
    </div>` : ''}
    <details class="extras" data-campo="extras" hidden>
      <summary>${inicial === 'europa' ? 'Tem FGTS ou valor à vista?' : 'Tem FGTS, valor à vista ou outro sinal?'}</summary>
      <div class="campos">
        <div class="campo"><label for="sim-fgts">FGTS (R$)</label><input type="text" id="sim-fgts" inputmode="decimal" autocomplete="off"></div>
        <div class="campo"><label for="sim-avista">À vista (R$)</label><input type="text" id="sim-avista" inputmode="decimal" autocomplete="off"></div>
        <div class="campo largo" data-campo="sinal"><label for="sim-sinal">Sinal desejado (R$)</label><input type="text" id="sim-sinal" inputmode="decimal" autocomplete="off"><span class="dica">Em branco, usa o sinal padrão do empreendimento.</span></div>
      </div>
    </details>
  </div>
  <button class="botao primario" type="submit">Calcular estimativa</button>
  <p class="alerta" data-alerta role="alert" hidden></p>
  <div class="resultado" data-resultado aria-live="polite">
    <div class="cabeca"><strong data-titulo></strong><span class="selo" data-selo>Estimativa</span></div>
    <dl class="numeros" data-numeros></dl>
    <p class="nota" data-avisos hidden></p>
    <pre class="mensagem" data-mensagem tabindex="0" aria-label="Texto pronto para o WhatsApp"></pre>
    <div class="acoes">
      <a class="botao whats" data-whats href="https://wa.me/" target="_blank" rel="noopener">Enviar no WhatsApp</a>
      <button class="botao contorno" type="button" data-copiar>Copiar texto</button>
      <button class="botao azul largo" type="button" data-pdf>Gerar proposta em PDF</button>
    </div>
    <p class="nota">Estimativa comercial, sujeita à análise de crédito da Caixa. O cálculo é feito no seu aparelho: nenhum dado do cliente é enviado ao site.</p>
  </div>
</form>`;
}

// Proposta para imprimir ou salvar em PDF (duas páginas A4). O app.js preenche os campos data-p.
const LOGO = { aguas: 'aguas-logo', primavera: 'primavera-logo', saomiguel: 'saomiguel-logo', europa: 'europa-logo' };
const CAPA = { aguas: 'b-aguas', primavera: 'b-primavera', saomiguel: 'b-saomiguel', europa: 'b-europa' };
function proposta(e) {
  const marcas = `<img class="p-vitrya" src="/assets/img/vitrya-oficial.png" alt="Vitrya Imóveis">`;
  const projeto = `<img class="p-projeto" src="/assets/img/${LOGO[e.id]}.png" alt="${e.nome}">`;
  return `<div class="proposta" data-proposta aria-hidden="true">
  <article class="pagina capa-p">
    <header class="p-topo">${marcas}<span>Proposta personalizada<small>Simulação Minha Casa Minha Vida</small></span>${projeto}</header>
    <div class="p-visual">
      <img src="/assets/img/${CAPA[e.id]}.webp" alt="">
      <div class="p-sombra"></div>
      <div class="p-chamada"><span>Uma nova história começa aqui</span><h2>Uma proposta criada para <em data-p="primeiro">você</em>.</h2><p>${e.nome} · ${e.local}, ${SITE.uf}</p></div>
      <small>Imagem artística ilustrativa</small>
    </div>
    <div class="p-resumo">
      <div><small>Cliente</small><b data-p="nome"></b></div>
      <div><small>Condição estimada</small><b data-p="programa"></b></div>
      <div><small>Data da proposta</small><b data-p="data"></b></div>
    </div>
    <div class="p-decisao" data-p="destaques"></div>
    <footer class="p-rodape"><span>Vitrya Imóveis</span><p>${e.nome} · Proposta estimada</p><b>01 / 02</b></footer>
  </article>
  <article class="pagina">
    <header class="p-topo fino">${marcas}<span>Proposta personalizada · ${e.nome}</span>${projeto}</header>
    <div class="p-titulo"><span>Sua condição</span><h2>Números claros. <em>Decisão segura.</em></h2></div>
    <dl class="p-numeros" data-p="numeros"></dl>
    <h3>Detalhamento</h3>
    <div class="p-texto" data-p="texto"></div>
    <p class="p-aviso" data-p="avisos"></p>
    <p class="p-nota">Estimativa comercial, sujeita à análise de crédito da Caixa e à disponibilidade de unidades. Não representa aprovação de financiamento. Valores podem mudar conforme a renda comprovada, a idade e as regras vigentes do programa.</p>
    <div class="p-contato"><b>${SITE.nome}</b><span>${SITE.cidade}, ${SITE.uf} · WhatsApp ${SITE.whatsappExibido} · vitryaimoveis.com</span></div>
    <footer class="p-rodape"><span>Vitrya Imóveis</span><p>${e.nome} · Proposta estimada</p><b>02 / 02</b></footer>
  </article>
</div>`;
}

function parceiro() {
  return `<section class="secao parcerias" id="parcerias">
  <div class="faixa">
    <div class="convite">
      <div class="texto">
        <span class="sobre">Parcerias</span>
        <h2>Corretores e imobiliárias são bem-vindos</h2>
        <p>O simulador é aberto. Use com os seus clientes, no seu atendimento. Se quiser vender algum destes empreendimentos em parceria, a gente conversa.</p>
        <ul class="provas">
          <li>Seu cliente continua seu: o site não pede nome, telefone nem cadastro</li>
          <li>Texto da simulação sai neutro, pronto para você enviar</li>
          <li>Parceria combinada por empreendimento, direto com o ${SITE.responsavel}</li>
        </ul>
      </div>
      <div class="acao">
        <a class="botao whats" href="${zap('Olá, Anderson! Vi o simulador da Vitrya e quero conversar sobre parceria.')}" target="_blank" rel="noopener">Conversar sobre parceria</a>
        <a class="botao azul" href="/fluxo-aguas-do-cerrado/">Gerar fluxo de pagamento</a>
        <p class="telefone">WhatsApp ${SITE.whatsappExibido}</p>
      </div>
    </div>
  </div>
</section>`;
}

// ── Páginas ───────────────────────────────────────────────────────────────
const negocio = {
  '@context': 'https://schema.org', '@type': 'RealEstateAgent', '@id': SITE.url + '/#vitrya',
  name: SITE.nome, url: SITE.url + '/', image: SITE.url + '/assets/img/og.jpg', logo: SITE.url + '/assets/img/vitrya-oficial.png',
  telephone: '+' + SITE.whatsapp, sameAs: [SITE.instagram],
  address: { '@type': 'PostalAddress', addressLocality: SITE.cidade, addressRegion: SITE.uf, addressCountry: 'BR' },
  areaServed: [{ '@type': 'City', name: 'Lucas do Rio Verde' }],
  description: 'Imobiliária em Lucas do Rio Verde com simulador Minha Casa Minha Vida aberto para corretores e imobiliárias.',
};
const faq = {
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: PERGUNTAS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
};

// Manchetes coletadas por scripts/noticias.mjs. Sem o arquivo, a seção não aparece.
function noticias() {
  let dados;
  try { dados = JSON.parse(readFileSync(new URL('../data/noticias.json', import.meta.url), 'utf8')); } catch { return ''; }
  if (!dados.itens?.length) return '';
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const dia = (d) => { const [a, m, dd] = d.split('-'); return `${dd}/${m}/${a}`; };
  return `<section class="secao branca" id="noticias">
  <div class="faixa">
    <div class="cabecalho">
      <span class="sobre">Mercado em Mato Grosso</span>
      <h2>O que saiu sobre habitação e imóveis</h2>
      <p>Manchetes de veículos de imprensa e órgãos públicos. Cada link abre a matéria no site de origem.</p>
    </div>
    <ul class="manchetes">
      ${dados.itens.map((n) => `<li><a href="${esc(n.link)}" target="_blank" rel="noopener nofollow">
        <span class="fonte">${esc(n.fonte)} · <time datetime="${n.data}">${dia(n.data)}</time></span>
        <strong>${esc(n.titulo)}</strong>
        <span class="ler">Ler na fonte <span aria-hidden="true">↗</span></span>
      </a></li>`).join('\n      ')}
    </ul>
    <p class="nota-fonte">Seleção automática atualizada em ${dia(dados.atualizado)}. O conteúdo é de responsabilidade de cada veículo.</p>
  </div>
</section>`;
}

function chamadaPP() {
  return `<section class="c4-chamada">
  <div class="faixa"><a href="${PP}">
    <img src="/assets/img/pp-capa.webp" alt="Maquete 3D do Parque Primavera vista do alto" width="1200" height="675" loading="lazy">
    <span class="c4-ch-txt"><span class="sobre">Parque Primavera · ViaSul</span>
    <strong>Sol da manhã ou sol da tarde?</strong>
    <span>Gire a maquete dos 28 blocos, escolha o apartamento e veja a que horas o sol bate na janela.</span>
    <span class="botao primario">Abrir a maquete 3D</span></span>
  </a></div>
</section>`;
}

function chamadaCond4(home) {
  return `<section class="c4-chamada${home ? ' na-home' : ''}">
  <div class="faixa"><a href="${COND4}">
    <img src="/assets/img/cond4-capa.webp" alt="Maquete 3D do Condomínio 4 vista do alto" width="1200" height="675" loading="lazy">
    <span class="c4-ch-txt"><span class="sobre">Águas do Cerrado · Condomínio 4</span>
    <strong>Ande pelo condomínio antes de ele existir</strong>
    <span>Gire a maquete, escolha o bloco e veja a que horas o sol bate em cada apartamento.</span>
    <span class="botao primario">Abrir a maquete 3D</span></span>
  </a></div>
</section>`;
}

// ── Página inicial ───────────────────────────────────────────────────────
// Disponibilidade lida dos espelhos diários (Ilha e Dommus) na hora de montar o site.
const lerSituacao = (arq) => { try { return JSON.parse(readFileSync(join(PUBLIC, 'assets', arq), 'utf8')); } catch { return null; } };
const contar = (o) => Object.values(o || {}).reduce((n, l) => n + l.length, 0);
function livresHoje() {
  const c4 = lerSituacao('cond4-situacao.json'), pp = lerSituacao('pp-situacao.json');
  const dia = (d) => new Date(d).toLocaleDateString('pt-BR', { timeZone: 'America/Cuiaba', day: '2-digit', month: '2-digit' });
  return {
    aguas: c4 && [`${448 - contar(c4.indisponiveis)} livres no Condomínio 4`, dia(c4.atualizado)],
    primavera: pp && [`${contar(pp.disponiveis)} livres`, dia(pp.atualizado)],
  };
}
// foco: até que renda a capa destaca cada um. O Águas é o carro-chefe e fica com a maior parte.
const HOME = {
  aguas: { foto: 'b-aguas', preco: ['Valor de referência', 'R$ 210 mil'], renda: 'até R$ 9.600', faixa: [0, 9600], foco: 6400, frase: 'Bairro planejado, com ruas internas, praça e paisagismo.' },
  primavera: { foto: 'b-primavera', preco: ['Venda', 'R$ 279.713,77'], renda: 'a partir de R$ 5.000', faixa: [5000, 1e9], foco: 9600, frase: 'Condomínio-clube com piscinas e 2 quartos.' },
  saomiguel: { foto: 'b-saomiguel', preco: ['Valor de referência', 'R$ 350 mil'], renda: 'a partir de R$ 6.500', faixa: [6500, 1e9], foco: 12500, frase: 'Opções com suíte e sacada.' },
  europa: { foto: 'b-europa', preco: ['2 quartos', 'desde R$ 364 mil'], renda: 'acima de R$ 5.000', faixa: [5001, 1e9], foco: 1e9, frase: 'Elevador, piscina e jardim privativo no térreo.' },
};
const SETA = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M4 10h12M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function heroHome() {
  return `<section class="hm-hero" data-renda>
  <div class="hm-fotos" aria-hidden="true">
    ${EMP.map((e, i) => `<picture data-foto="${e.id}"${i ? '' : ' class="on"'}><source media="(min-width: 720px)" srcset="/assets/img/${HOME[e.id].foto}.webp"><img src="/assets/img/${HOME[e.id].foto}-m.webp" alt="" width="1600" height="900" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></picture>`).join('\n    ')}
  </div>
  <div class="hm-larg hm-titulo">
    <h1>Encontre o apartamento que combina com a sua renda</h1>
    <p>Minha Casa Minha Vida em ${SITE.cidade}, com entrada e parcela estimadas na hora.</p>
  </div>
  <div class="hm-larg hm-passa" role="group" aria-label="Empreendimentos na foto">
    <div class="hm-nomes">${EMP.map((e, i) => `<p data-nome="${e.id}"${i ? ' hidden' : ''}><strong>${e.nome}</strong><span>${HOME[e.id].frase}</span></p>`).join('')}</div>
    <div class="hm-setas">
      <button type="button" data-passo="-1" aria-label="Empreendimento anterior">${SETA}</button>
      ${EMP.map((e, i) => `<button type="button" class="hm-ponto" data-ir="${e.id}" aria-label="Ver ${e.nome}"${i ? '' : ' aria-current="true"'}></button>`).join('')}
      <button type="button" data-passo="1" aria-label="Próximo empreendimento">${SETA}</button>
      <button type="button" class="hm-parar" data-parar>Pausar</button>
    </div>
  </div>
  <div class="hm-larg">
    <div class="hm-busca">
      <div class="hm-renda">
        <label for="hm-renda">Renda da família por mês</label>
        <output for="hm-renda" data-valor>R$ 4.000</output>
        <input id="hm-renda" type="range" min="1500" max="15000" step="100" value="4000">
        <span class="hm-pontas"><span>R$ 1.500</span><span>R$ 15.000</span></span>
      </div>
      <div class="hm-opcoes">
        ${EMP.map((e, i) => `<a${i ? '' : ' class="hm-chefe"'} href="/${e.slug}/#simulador" target="_blank" rel="noopener" data-foco="${HOME[e.id].foco}" data-op="${e.id}" data-de="${HOME[e.id].faixa[0]}" data-ate="${HOME[e.id].faixa[1]}">
          <span><strong>${e.nome.replace(' Residence', '').replace('Residencial ', '')}</strong><small>${HOME[e.id].renda.replace(/^./, (l) => l.toUpperCase()).replace('$ ', () => '$\u00a0')}${i ? '' : `<em>${DESTAQUE[e.id]}</em>`}</small></span>
          <b>Simular ${SETA}</b>
        </a>`).join('\n        ')}
      </div>
    </div>
    <p class="hm-legal">Sem cadastro e sem CPF. Estimativa sujeita à análise de crédito. Imagens ilustrativas.</p>
  </div>
</section>`;
}

function enderecos() {
  const livres = livresHoje();
  return `<section class="hm-sec" id="empreendimentos">
  <div class="hm-larg">
    <div class="hm-cab"><h2>Quatro endereços para morar em Lucas</h2><p>Abra um deles para ver as condições e simular.</p></div>
    <div class="hm-grade">
      ${EMP.map((e) => { const h = HOME[e.id], l = livres[e.id]; return `<a class="hm-cartao" href="/${e.slug}/">
        <img src="/assets/img/${h.foto}.webp" alt="Imagem ilustrativa do ${e.nome}" width="1600" height="900" loading="lazy">
        ${l ? `<span class="hm-livres">${l[0]}<small>conferido em ${l[1]}</small></span>` : ''}
        <span class="hm-info">
          <strong>${e.nome}</strong><span>${h.frase}</span>
          <span class="hm-dados"><span><small>${h.preco[0]}</small>${h.preco[1]}</span><span><small>Renda da família</small>${h.renda}</span></span>
        </span>
      </a>`; }).join('\n      ')}
    </div>
    <a class="hm-outros" id="imoveis" href="${PORTAL}" target="_blank" rel="noopener"><span><strong>Procura casa, terreno ou aluguel?</strong> Veja os outros imóveis da ${SITE.nome}.</span>${SETA}</a>
  </div>
</section>`;
}

function maquetesHome() {
  return `<section class="hm-3d">
  <div class="hm-larg">
    <div class="hm-3d-txt">
      <h2>Veja o sol entrar antes de escolher o apartamento</h2>
      <p>Nas maquetes 3D você gira o condomínio, passa as horas do dia e descobre se o apartamento pega sol da manhã ou da tarde. Dá para ver também quais ainda estão livres.</p>
    </div>
    <div class="hm-tela">
      <video data-sol muted loop playsinline preload="none" poster="/assets/img/cond4-dia.webp" width="1280" height="720" aria-label="Maquete do Condomínio 4 com o sol passando do amanhecer ao fim da tarde"><source src="/assets/video/cond4-dia.mp4" type="video/mp4"></video>
      <span class="hm-hora" data-hora aria-hidden="true">08:00</span>
      <button type="button" class="hm-pausa" data-pausa>Pausar</button>
    </div>
    <div class="hm-maq">
      <a href="${COND4}"><span><strong>Condomínio 4, Águas do Cerrado</strong><small>14 blocos, 448 apartamentos</small></span><b>Abrir maquete ${SETA}</b></a>
      <a href="${PP}"><span><strong>Parque Primavera</strong><small>28 blocos, 448 apartamentos</small></span><b>Abrir maquete ${SETA}</b></a>
    </div>
  </div>
</section>`;
}

function corretores() {
  return `<section class="hm-sec hm-claro" id="parcerias">
  <div class="hm-larg hm-dois">
    <div class="hm-lado">
      <h2>Corretores e imobiliárias usam junto</h2>
      <p>O simulador é aberto. O texto sai neutro, pronto para o seu WhatsApp, e o seu cliente continua sendo seu.</p>
      <a class="hm-link" href="${zap('Olá, Anderson! Vi o simulador da Vitrya e quero conversar sobre parceria.')}" target="_blank" rel="noopener">Conversar sobre parceria ${SETA}</a>
    </div>
    <div class="hm-linhas">
      ${FERRAMENTAS.slice(2).map(([h, n, d]) => `<a href="${h}"><strong>${n}</strong><span>${d}</span>${SETA}</a>`).join('\n      ')}
    </div>
  </div>
</section>`;
}

function duvidasHome() {
  return `<section class="hm-sec" id="duvidas">
  <div class="hm-larg hm-dois">
    <div class="hm-lado"><h2>Antes de simular</h2><p>O que mais perguntam sobre a estimativa.</p></div>
    <div class="hm-faq">
      ${PERGUNTAS.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n      ')}
    </div>
  </div>
</section>`;
}

const inicio = `${cabeca({
  titulo: 'Vitrya Imóveis',
  descricao: 'Simule o Minha Casa Minha Vida em Lucas do Rio Verde: Águas do Cerrado, Parque Primavera, São Miguel e Europa II. Resultado pronto para o WhatsApp. Aberto para corretores e imobiliárias.',
  caminho: '/', jsonld: [negocio, faq],
}).replace('<link rel="stylesheet" href="/assets/css/site.css">', '<link rel="stylesheet" href="/assets/css/site.css">\n<link rel="stylesheet" href="/assets/css/home.css">')
  .replace('<body>', '<body class="home">')
  .replace(/(<a href="\/" aria-label="[^"]+">)(<img [^>]+>)/, `$1$2<img class="lg-branco" src="/assets/img/vitrya-branco.png" alt="" width="640" height="229">`)}
${heroHome()}
${enderecos()}
${maquetesHome()}
${corretores()}
${duvidasHome()}
${noticias()}
${rodape().replace('<script type="module" src="/assets/js/app.js"></script>', '<script type="module" src="/assets/js/home.js"></script>')}`;

function paginaEmp(e) {
  const titulo = `Vitrya | ${e.nome} em ${e.local}`;
  const descricao = `${e.chamada} Simule entrada, sinal e parcelas do ${e.nome}, em ${e.local}/${SITE.uf}, e envie o resultado pelo WhatsApp.`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: SITE.url + '/' },
      { '@type': 'ListItem', position: 2, name: e.nome, item: `${SITE.url}/${e.slug}/` },
    ] },
    { '@context': 'https://schema.org', '@type': 'Residence', name: e.nome, description: e.resumo, url: `${SITE.url}/${e.slug}/`,
      image: `${SITE.url}/assets/img/${e.img}.webp`,
      address: { '@type': 'PostalAddress', addressLocality: e.local, addressRegion: SITE.uf, addressCountry: 'BR' } },
  ];
  return `${cabeca({ titulo, descricao, caminho: `/${e.slug}/`, jsonld: ld })}
<section class="capa">
  <img src="/assets/img/${e.img}.webp" alt="Imagem artística do ${e.nome}" width="960" height="540" fetchpriority="high">
  <div class="faixa">
    <span class="sobre">${e.local}, ${SITE.uf}</span>
    <h1>${e.nome}</h1>
    <p>${e.chamada}</p>${e.id === 'aguas' ? `
    <p class="c4-btn-capa"><a class="botao primario" href="${COND4}">Ver o Condomínio 4 em 3D</a></p>` : e.id === 'primavera' ? `
    <p class="c4-btn-capa"><a class="botao primario" href="${PP}">Ver o Parque Primavera em 3D</a></p>` : ''}
  </div>
</section>
<div class="faixa">
  <p class="migalha"><a href="/">Início</a> / ${e.nome}</p>
  <div class="duas">
    <div class="ficha">
      <p>${e.resumo}</p>
      <dl>${e.fatos.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <h2>O que entra na simulação</h2>
      <ul>${e.pontos.map((p) => `<li>${p}</li>`).join('')}</ul>
      <figure>
        <img src="/assets/img/${e.img2}.webp" alt="${e.nome}: imagem artística" width="960" height="540" loading="lazy">
        <figcaption>Imagem artística ilustrativa.</figcaption>
      </figure>
      <p><a class="botao whats" href="${zap(`Olá, Anderson! Quero saber mais sobre o ${e.nome}.`)}" rel="noopener">Falar com a Vitrya sobre o ${e.nome.replace('Residencial ', '')}</a></p>
    </div>
    ${simulador(e.id)}
  </div>
</div>
${e.id === 'aguas' ? chamadaCond4(false) : e.id === 'primavera' ? chamadaPP() : ''}
${parceiro()}
${proposta(e)}
${rodape()}`;
}

const privacidade = `${cabeca({
  titulo: 'Vitrya | Privacidade',
  descricao: 'Como o site da Vitrya Imóveis trata os dados: o simulador calcula no seu aparelho e não envia nem armazena dados de clientes.',
  caminho: '/privacidade/',
})}
<div class="faixa prosa">
  <h1>Privacidade</h1>
  <p>Este site foi feito para corretores simularem e compartilharem condições de compra. Ele não tem cadastro, não usa cookies de publicidade e não tem pixel de rastreamento.</p>
  <h2>Simulador</h2>
  <p>O cálculo acontece no seu navegador. Nome, idade, renda e demais dados digitados não são enviados nem armazenados pela Vitrya.</p>
  <h2>Cadastro Ilha</h2>
  <p>Na leitura de documentos, os arquivos enviados pelo corretor seguem por conexão segura ao servidor da Vitrya e a um serviço de inteligência artificial, apenas para extrair os dados do cadastro. Os arquivos e os dados lidos não ficam guardados: o servidor registra somente a quantidade de arquivos e o horário da leitura. O acesso exige código fornecido pela Vitrya.</p>
  <h2>WhatsApp</h2>
  <p>Ao tocar em um botão de WhatsApp, o texto é aberto no seu aplicativo e só é enviado se você confirmar. A partir daí valem as regras do WhatsApp.</p>
  <h2>Contato</h2>
  <p>Dúvidas sobre privacidade: fale com o ${SITE.responsavel} pelo WhatsApp ${SITE.whatsappExibido}.</p>
  <p class="nota">Atualizado em 15/12/2026.</p>
</div>
${rodape()}`;

const naoEncontrada = `${cabeca({ titulo: 'Vitrya | Página não encontrada', descricao: 'Página não encontrada.', caminho: '/404.html' })}
<div class="faixa prosa">
  <h1>Página não encontrada</h1>
  <p>O endereço pode ter mudado. Volte ao início para simular.</p>
  <p><a class="botao primario" href="/">Ir para o início</a></p>
</div>
${rodape()}`.replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"');

// ── Gerador de fluxo (cliente aprovado) — Águas do Cerrado ────────────────
const FLUXO = '/fluxo-aguas-do-cerrado/';
function paginaFluxo() {
  const e = EMP.find((x) => x.id === 'aguas');
  const folha = proposta(e)
    .replace('class="proposta"', 'class="proposta enxuta"')
    .replaceAll('Simulação Minha Casa Minha Vida', 'Cliente aprovado')
    .replaceAll('Proposta personalizada', 'Condição de pagamento')
    .replaceAll('Condição estimada', 'Financiamento aprovado')
    .replaceAll('Data da proposta', 'Data')
    .replaceAll('Proposta estimada', 'Condição aprovada')
    .replace(/<p class="p-nota">[^<]*<\/p>/, '<p class="p-nota">Valores conforme a aprovação informada pelo correspondente bancário. A escolha da unidade depende da disponibilidade do condomínio. Confira os dados antes de assinar.</p>');
  const campo = (id, rotulo, extra = '') => `<div class="campo"><label for="${id}">${rotulo}</label><input type="text" id="${id}" inputmode="decimal" autocomplete="off"${extra}></div>`;
  return `${cabeca({ titulo: 'Vitrya | Gerador de fluxo', descricao: 'Gere o fluxo de pagamento do cliente aprovado no Residencial Águas do Cerrado a partir do print do pré-cadastro.', caminho: FLUXO })}
${abas(FLUXO)}
<div class="fluxo larga">
  <section class="cd-capa">
    <img class="cd-foto" src="/assets/img/aguas-do-cerrado.webp" alt="" width="960" height="540">
    <div class="faixa">
      <div class="cd-titulo">
        <span class="sobre">Cliente aprovado · Águas do Cerrado</span>
        <h1>Gerar fluxo de pagamento</h1>
        <p>Envie o print do pré-cadastro, confira os valores e receba o texto do WhatsApp e o PDF prontos.</p>
      </div>
      <span class="cd-logo"><img src="/assets/img/aguas-logo.png" alt="Residencial Águas do Cerrado" width="434" height="160"></span>
    </div>
  </section>
  <form class="faixa cd-grade" data-fluxo novalidate>
    <div class="cd-etapas">
      <section class="cd-etapa">
        <b class="cd-num" aria-hidden="true">1</b>
        <div class="cd-corpo">
          <h2>Print do pré-cadastro</h2>
          <label class="zona" data-zona for="fx-print">
            <input type="file" id="fx-print" accept="image/*" multiple>
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>
            <strong>Escolher o print</strong>
            <span>Ou arraste até aqui, ou cole com Ctrl+V. Pode enviar os dois: Pré-cadastro e Dados do Cliente.</span>
          </label>
          <p class="estado" data-estado role="status" hidden></p>
          <details class="fx-texto">
            <summary>Prefere colar o texto copiado do sistema?</summary>
            <div class="campo">
              <label for="fx-texto">Texto do pré-cadastro</label>
              <textarea id="fx-texto" rows="5" placeholder="Cole aqui os dados copiados da tela"></textarea>
              <button class="botao contorno" type="button" data-ler-texto>Ler dados do texto</button>
            </div>
          </details>
        </div>
      </section>
      <section class="cd-etapa">
        <b class="cd-num" aria-hidden="true">2</b>
        <div class="cd-corpo">
          <h2>Confira os valores</h2>
          <div class="campo fx-nome"><label for="fx-nome">Nome do cliente</label><input type="text" id="fx-nome" autocomplete="off" maxlength="80"></div>
          <h3>Financiamento</h3>
          <div class="campos">
            ${campo('fx-aprovado', 'Valor aprovado (R$)')}
            ${campo('fx-prestacao', 'Parcela do banco (R$)')}
            <div class="campo"><label for="fx-prazo">Prazo (meses)</label><input type="number" id="fx-prazo" inputmode="numeric" min="1" max="420"></div>
            <div class="campo"><label for="fx-tabela">Tabela</label><select id="fx-tabela"><option>PRICE</option><option>SAC</option></select></div>
          </div>
          <h3>Renda e subsídios</h3>
          <div class="campos">
            ${campo('fx-renda', 'Renda familiar (R$)')}
            ${campo('fx-estadual', 'MT PAR, pela renda (R$)')}
            ${campo('fx-federal', 'Subsídio federal (R$)')}
            ${campo('fx-municipal', 'Municipal, terreno (R$)')}
          </div>
          <h3>Imóvel, taxas e FGTS</h3>
          <div class="campos tres">
            ${campo('fx-imovel', 'Valor do imóvel (R$)', ' value="210.000,00"')}
            ${campo('fx-doc', 'Documentação (R$)', ' value="6.000,00"')}
            ${campo('fx-fgts', 'FGTS, informativo (R$)')}
          </div>
        </div>
      </section>
      <section class="cd-etapa">
        <b class="cd-num" aria-hidden="true">3</b>
        <div class="cd-corpo">
          <h2 id="fx-planos">Forma de pagamento da entrada</h2>
          <fieldset class="planos" aria-labelledby="fx-planos">
            <label><input type="radio" name="plano" value="sinal60" checked><span><b>Com sinal</b>R$ 1.000 + até 60 parcelas</span></label>
            <label><input type="radio" name="plano" value="zero18"><span><b>Sem sinal, curto</b>Até 18 parcelas, durante a obra</span></label>
            <label><input type="radio" name="plano" value="zero60"><span><b>Sem sinal, longo</b>Até 60 parcelas</span></label>
            <label><input type="radio" name="plano" value="tres"><span><b>As três opções</b>Para o cliente escolher</span></label>
          </fieldset>
          <label class="marcar"><input type="checkbox" id="fx-fiador"><span>Incluir fiador e correção pelo INCC + 1%. Marque somente se valer para este cliente.</span></label>
        </div>
      </section>
      <p class="alerta" data-alerta role="alert" hidden></p>
      <div class="fx-acoes">
        <button class="botao primario" type="submit">Gerar fluxo de pagamento</button>
        <button class="botao contorno" type="button" data-limpar>Limpar</button>
      </div>
    </div>
    <aside class="cd-lado">
      <h2>Antes de gerar</h2>
      <ul>
        <li><strong>Só cliente aprovado</strong><span>com a aprovação comprovada no sistema</span></li>
        <li><strong>Print da tela inteira</strong><span>sem cortar os nomes dos campos</span></li>
        <li><strong>Confira cada valor</strong><span>a borda verde mostra o que foi lido do print</span></li>
        <li><strong>MT PAR segue a renda</strong><span>vale a faixa, mesmo que o sistema mostre outro valor</span></li>
        <li><strong>FGTS é informativo</strong><span>não abate de novo na entrada</span></li>
      </ul>
      <p>Primeira vez aqui? Veja na tela como funciona, em menos de um minuto por vídeo.</p>
      <a class="botao contorno pequeno" href="${FLUXO}tutoriais/">Ver os tutoriais</a>
    </aside>
    <section class="fx-resultado" data-resultado aria-live="polite" hidden>
      <div class="fx-resumo">
        <div class="cabeca"><h2 data-titulo></h2><span class="selo" data-selo>Aprovado</span></div>
        <dl class="numeros" data-numeros></dl>
        <div class="fx-envio">
          <a class="botao whats" data-whats href="https://wa.me/" target="_blank" rel="noopener">Enviar no WhatsApp</a>
          <button class="botao contorno" type="button" data-copiar>Copiar texto</button>
          <button class="botao azul" type="button" data-pdf>Gerar PDF</button>
        </div>
      </div>
      <pre class="mensagem" data-mensagem tabindex="0" aria-label="Texto pronto para o WhatsApp"></pre>
    </section>
    <p class="nota cd-aviso">A leitura do print e o cálculo acontecem no seu aparelho: nenhum dado do cliente é enviado ao site. A leitura pode errar um número, confira com o print antes de enviar.</p>
  </form>
</div>
${folha}
${rodape().replace('<script type="module" src="/assets/js/app.js"></script>', '<script type="module" src="/assets/js/app.js"></script>\n<script type="module" src="/assets/js/fluxo-app.js"></script>')}`.replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"');
}

// ── Quem somos ────────────────────────────────────────────────────────────
const SOBRE = '/quem-somos/';
const FUNDADORES = [
  { nome: 'Anderson Ribeiro', papel: 'Corretor, gestor de empreendimentos e sócio-fundador', foto: 'anderson-quadrada',
    texto: 'Anderson lidera toda a frente de empreendimentos da Vitrya, dos lançamentos e imóveis na planta à estratégia comercial de cada projeto. Atua com Minha Casa, Minha Vida e crédito imobiliário, orienta a equipe de corretores e ajuda as famílias a entender quanto precisam de entrada, como ficam as parcelas e o que muda da simulação até a assinatura.' },
  { nome: 'João Gentilini', papel: 'Corretor, gestor de imóveis de terceiros e sócio-fundador', foto: 'joao',
    texto: 'João lidera a frente de imóveis de terceiros da Vitrya, cuidando da venda, da locação e das parcerias com proprietários, corretores e imobiliárias nessa área. Acompanha cada negociação da entrada do imóvel no portfólio até o fechamento, com atenção ao que foi combinado e ao próximo passo de cada parte.' },
];
const PILARES = [
  ['Parceria de verdade', 'O cliente continua de quem atende. Combinamos tudo antes, por empreendimento, e cumprimos o combinado.'],
  ['Transparência', 'Regras, valores e simulações abertas. Estimativa é estimativa: nada de promessa de aprovação.'],
  ['Ferramentas para todos', 'Simulador, fluxo de pagamento, cadastro e MO à disposição de corretores e imobiliárias parceiras.'],
  ['Perto de quem compra', 'Somos de Lucas do Rio Verde e conhecemos de perto o caminho do primeiro imóvel pelo Minha Casa Minha Vida.'],
];
function paginaSobre() {
  return `${cabeca({ titulo: 'Vitrya | Quem somos', descricao: 'Conheça a Vitrya Imóveis, de Lucas do Rio Verde: os fundadores Anderson Ribeiro e João Gentilini e a nossa ideia de um mercado de parcerias honestas e fortes.', caminho: SOBRE })}
<section class="qs-capa">
  <img src="/assets/img/aguas-2.webp" alt="" width="960" height="540">
  <div class="faixa">
    <span class="sobre">Quem somos</span>
    <h1>Uma imobiliária feita de parcerias honestas e fortes</h1>
    <p>A Vitrya nasceu em ${SITE.cidade} com uma ideia simples: o mercado imobiliário cresce quando corretores e imobiliárias trabalham juntos, com combinados claros e respeito pelo cliente de cada um.</p>
  </div>
</section>
<section class="secao branca">
  <div class="faixa">
    <div class="cabecalho"><span class="sobre">Fundadores</span><h2>Quem está à frente da Vitrya</h2></div>
    <div class="qs-fundadores">
      ${FUNDADORES.map((f) => `<article class="qs-pessoa">
        <img class="qs-foto" src="/assets/img/${f.foto}.webp" alt="${f.nome}, fundador da Vitrya" width="480" height="480" loading="lazy">
        <div><h3>${f.nome}</h3><p class="qs-papel">${f.papel}</p><p>${f.texto}</p></div>
      </article>`).join('\n      ')}
    </div>
  </div>
</section>
<section class="secao branca qs-visao-sec">
  <div class="faixa qs-visao">
    <div class="cabecalho"><span class="sobre">Nossa visão</span><h2>Um mercado que cresce junto</h2></div>
    <div class="qs-visao-texto">
      <p class="qs-abre">Uma família que está comprando o primeiro imóvel precisa saber quanto pode pagar, quanto terá de entrada e o que acontece depois da simulação. Foi para tornar esse caminho mais claro que a Vitrya nasceu em Lucas do Rio Verde.</p>
      <p>Queremos construir uma rede em que corretores, imobiliárias e construtoras possam somar forças. Para nós, parceria tem que funcionar na prática: quem trouxe o cliente é respeitado, quem assume o atendimento sabe o que fazer e a família não precisa contar a mesma história a cada conversa.</p>
      <p>É para isso que investimos em formação e tecnologia. A simulação ajuda o cliente a comparar opções antes de decidir. O CRM dá ao corretor o histórico e o próximo passo. E, quando surge uma dúvida que exige experiência, tem gente de verdade para orientar.</p>
      <p>Queremos que mais famílias cheguem à chave da casa própria sabendo exatamente o que escolheram e por quê. Esse é o mercado que a Vitrya quer ajudar a construir, a partir de Lucas do Rio Verde.</p>
    </div>
  </div>
</section>
<section class="secao">
  <div class="faixa">
    <div class="cabecalho"><span class="sobre">Nossa ideia</span><h2>O que guia o nosso trabalho</h2></div>
    <ol class="qs-pilares">
      ${PILARES.map(([t, d]) => `<li><strong>${t}</strong><span>${d}</span></li>`).join('\n      ')}
    </ol>
  </div>
</section>
<section class="qs-frase">
  <div class="faixa">
    <blockquote><p>Acreditamos que ninguém precisa disputar cliente para crescer. Juntos, vendemos mais e atendemos melhor.</p><footer>Anderson Ribeiro e João Gentilini</footer></blockquote>
    <div class="qs-cta">
      <a class="botao primario" href="/#empreendimentos">Ver empreendimentos</a>
      <a class="botao claro" href="${zap('Olá! Vim pela página Quem somos da Vitrya e quero conversar sobre parceria.')}" rel="noopener">Conversar sobre parceria</a>
    </div>
  </div>
</section>
${rodape()}`;
}

// ── Vitrine de imóveis (lida do CRM) ──────────────────────────────────────
function paginaImoveis() {
  return `${cabeca({ titulo: 'Vitrya | Imóveis para comprar e alugar', descricao: `Casas, apartamentos, terrenos, salas comerciais e áreas rurais para comprar ou alugar em ${SITE.cidade} e região, com fotos e valores atualizados.`, caminho: '/imoveis/' }).replace('</head>', '<link rel="stylesheet" href="/assets/css/imoveis.css">\n</head>')}
<section class="im-capa">
  <div class="faixa">
    <h1>Imóveis para comprar e alugar</h1>
    <p>Casas, apartamentos, terrenos, comerciais e áreas rurais em ${SITE.cidade} e região. A lista vem direto do nosso sistema, então o que aparece aqui é o que está disponível.</p>
    <div data-vitrine data-zap="${SITE.whatsapp}" id="vitrine">
      <form class="im-filtros" aria-label="Filtrar imóveis">
        <label>Quero<select name="purpose"><option value="">Comprar ou alugar</option><option value="sale">Comprar</option><option value="rent">Alugar</option></select></label>
        <label>Tipo<select name="kind"><option value="">Todos</option><option value="house">Casa</option><option value="apartment">Apartamento</option><option value="land">Terreno</option><option value="commercial">Comercial</option><option value="rural">Rural</option></select></label>
        <label>Quartos<select name="bedrooms"><option value="">Qualquer</option><option value="1">1 ou mais</option><option value="2">2 ou mais</option><option value="3">3 ou mais</option><option value="4">4 ou mais</option></select></label>
        <label class="im-busca">Bairro, cidade ou código<input name="location" type="search" maxlength="80" placeholder="Ex.: Veneza, Sorriso, COD-000370" autocomplete="off"></label>
      </form>
    </div>
  </div>
</section>
<section class="secao">
  <div class="faixa" data-vitrine-lista>
    <div class="im-lista" data-lista></div>
    <p class="im-aviso" data-aviso role="status" aria-live="polite">Carregando imóveis…</p>
    <div class="im-mais"><button type="button" class="botao contorno" data-mais hidden>Ver mais imóveis</button></div>
  </div>
</section>
<div class="im-ficha" data-ficha hidden role="dialog" aria-modal="true" aria-label="Detalhes do imóvel">
  <div class="im-ficha-caixa"><button type="button" class="im-fechar" data-fechar>Fechar</button><div class="im-ficha-corpo" data-ficha-corpo></div></div>
</div>
<script type="module" src="/assets/js/imoveis.js"></script>
${rodape()}`;
}

// ── Abas das ferramentas do corretor ──────────────────────────────────────
function abas(atual) {
  const itens = [['/cadastro-ilha/', 'Cadastro Ilha'], ['/gerar-mo/', 'Gerar MO'], [FLUXO, 'Gerar fluxo'], [`${FLUXO}tutoriais/`, 'Tutoriais']];
  return `<nav class="abas" aria-label="Ferramentas"><div class="faixa">${itens.map(([href, nome]) => `<a href="${href}"${href === atual ? ' aria-current="page"' : ''}>${nome}</a>`).join('')}</div></nav>`;
}

// ── Gerar MO: nome e CPF sobre as matrizes em branco ──────────────────────
const MO = '/gerar-mo/';
function paginaMO() {
  const opcoes = ['lucas', 'sinop', 'primavera', 'saomiguel'].map((k) => {
    const m = MOS[k];
    const ilha = MOS_ILHA.includes(k);
    return `<label><input type="checkbox" name="mo" value="${k}"><span><b>${m.empreendimento}</b>${ilha ? `CCA ${m.rotulo}` : 'CCA Lucas do Rio Verde'}<small>${m.cca}</small></span></label>`;
  }).join('\n            ');
  return `${cabeca({ titulo: 'Vitrya | Gerar MO', descricao: 'Gere o MO de pesquisa cadastral com nome e CPF: Águas do Cerrado, Parque Primavera e São Miguel.', caminho: MO })}
${abas(MO)}
<div class="fluxo larga">
  <section class="cd-capa">
    <img class="cd-foto" src="/assets/img/aguas-do-cerrado.webp" alt="" width="960" height="540">
    <div class="faixa">
      <div class="cd-titulo">
        <span class="sobre">Autorização de pesquisa cadastral</span>
        <h1>Gerar MO</h1>
        <p>Escolha o empreendimento, digite nome e CPF e baixe o PDF pronto para assinatura.</p>
      </div>
    </div>
  </section>
  <form class="faixa cd-grade" data-mo novalidate>
    <div class="cd-etapas">
      <section class="cd-etapa">
        <b class="cd-num" aria-hidden="true">1</b>
        <div class="cd-corpo">
          <h2 id="mo-qual">Qual MO você quer?</h2>
          <fieldset class="planos" aria-labelledby="mo-qual">
            ${opcoes}
          </fieldset>
          <p class="nota">Pode marcar mais de um. Sai um PDF para cada.</p>
        </div>
      </section>
      <section class="cd-etapa">
        <b class="cd-num" aria-hidden="true">2</b>
        <div class="cd-corpo">
          <h2>Quem vai assinar</h2>
          <div class="mo-pessoa">
            <div class="campo"><label for="mo-nome">Nome completo</label><input type="text" id="mo-nome" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="80"></div>
            <div class="campo"><label for="mo-cpf">CPF</label><input type="text" id="mo-cpf" data-cpf inputmode="numeric" autocomplete="off" maxlength="14"></div>
          </div>
          <div class="mo-pessoa" data-segundo hidden>
            <div class="campo"><label for="mo-nome2">Nome completo do segundo</label><input type="text" id="mo-nome2" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="80"></div>
            <div class="campo"><label for="mo-cpf2">CPF do segundo</label><input type="text" id="mo-cpf2" data-cpf inputmode="numeric" autocomplete="off" maxlength="14"></div>
            <button type="button" class="mo-link" data-menos>Tirar a segunda pessoa</button>
          </div>
          <button type="button" class="mo-link" data-mais>+ Adicionar cônjuge ou segundo proponente</button>
        </div>
      </section>
      <p class="alerta" data-alerta role="alert" hidden></p>
      <div class="fx-acoes">
        <button class="botao primario" type="submit" data-gerar>Gerar MO</button>
        <button class="botao contorno" type="reset">Limpar</button>
      </div>
      <section class="mo-pronto" data-resultado aria-live="polite" hidden>
        <h2>MO pronto</h2>
        <p data-para></p>
        <ul data-lista></ul>
      </section>
    </div>
    <aside class="cd-lado">
      <h2>Antes de enviar</h2>
      <ul>
        <li><strong>Nome igual ao documento</strong><span>completo, sem abreviar</span></li>
        <li><strong>CPF conferido</strong><span>a borda verde mostra que o número é válido, não de quem ele é</span></li>
        <li><strong>Data de hoje</strong><span data-hoje></span></li>
        <li><strong>Assinatura em branco</strong><span>o cliente assina pelo Autentique</span></li>
      </ul>
      <a class="botao contorno pequeno" href="${TUTORIAIS}#video-6">Ver o tutorial</a>
      <p>Tem os documentos do cliente da Ilha? O Cadastro Ilha lê tudo e já entrega o MO.</p>
      <a class="botao contorno pequeno" href="/cadastro-ilha/">Abrir o Cadastro Ilha</a>
    </aside>
    <p class="nota cd-aviso">O PDF é montado no seu aparelho: nome e CPF não são enviados nem guardados pelo site. Abra o PDF e confira antes de mandar para assinatura.</p>
  </form>
</div>
${rodape().replace('<script type="module" src="/assets/js/app.js"></script>', '<script type="module" src="/assets/js/app.js"></script>\n<script type="module" src="/assets/js/mo-app.js"></script>')}`.replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"');
}

// ── Cadastro Ilha: leitura de documentos e MO ─────────────────────────────
const CADASTRO = '/cadastro-ilha/';
const CADASTRO_API = 'https://app.ribeiroimoveis.net/api/public-cadastro-ilha/ler';
function paginaCadastro() {
  return `${cabeca({ titulo: 'Vitrya | Cadastro Ilha', descricao: 'Envie os documentos do cliente e receba os dados prontos para o pré-cadastro do Residencial Águas do Cerrado, com os dois MOs.', caminho: CADASTRO })}
${abas(CADASTRO)}
<div class="cadastro">
  <section class="cd-capa">
    <img class="cd-foto" src="/assets/img/aguas-do-cerrado.webp" alt="" width="960" height="540">
    <div class="faixa">
      <div class="cd-titulo">
        <span class="sobre">Pré-cadastro · Águas do Cerrado</span>
        <h1>Cadastro Ilha</h1>
        <p>Envie os documentos do cliente e receba tudo na ordem do sistema, pronto para copiar e colar.</p>
      </div>
      <span class="cd-logo"><img src="/assets/img/aguas-logo.png" alt="Residencial Águas do Cerrado" width="434" height="160"></span>
    </div>
  </section>
  <form class="faixa cd-grade" data-cadastro data-api="${CADASTRO_API}" novalidate>
    <div class="cd-etapas">
      <section class="cd-acesso" data-acesso hidden>
        <div class="campo">
          <label for="cd-codigo">Liberar este aparelho</label>
          <span class="dica">Abra a página pelo link que a Vitrya enviou aos corretores e este passo some. Sem o link, digite o código uma única vez.</span>
          <div class="cd-senha">
            <input type="password" id="cd-codigo" autocomplete="off" maxlength="60" placeholder="Código da Vitrya">
            <button type="button" data-liberar>Liberar</button>
          </div>
          <p class="cd-erro" data-acesso-erro role="alert" hidden></p>
        </div>
      </section>
      <section class="cd-etapa">
        <b class="cd-num" aria-hidden="true">1</b>
        <div class="cd-corpo">
          <h2>Documentos do cliente</h2>
          <label class="zona" data-zona for="cd-arquivos">
            <input type="file" id="cd-arquivos" accept="application/pdf,image/jpeg,image/png,image/webp" multiple>
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>
            <strong>Escolher arquivos</strong>
            <span>Ou arraste até aqui, ou cole um print com Ctrl+V. PDF, foto ou print: até 12 arquivos, 15 MB no total.</span>
          </label>
          <ul class="cd-arquivos" data-arquivos hidden></ul>
        </div>
      </section>
      <section class="cd-etapa">
        <b class="cd-num" aria-hidden="true">2</b>
        <div class="campo">
          <label for="cd-informado">Telefone, e-mail e observações (opcional)</label>
          <textarea id="cd-informado" rows="2" maxlength="600" placeholder="Ex.: 65 99999-0000, cliente@email.com"></textarea>
        </div>
      </section>
      <button class="botao primario" type="submit" data-ler disabled>Ler documentos</button>
      <p class="estado" data-estado role="status" hidden></p>
    </div>
    <aside class="cd-lado">
      <h2>O que enviar</h2>
      <ul>
        <li><strong>RG ou CNH</strong><span>frente e verso, sem cortar as bordas</span></li>
        <li><strong>Certidão</strong><span>nascimento, casamento ou averbada</span></li>
        <li><strong>Comprovante de endereço</strong><span>conta recente, com CEP visível</span></li>
        <li><strong>Renda</strong><span>holerites, extrato ou imposto de renda</span></li>
        <li><strong>Carteira de trabalho digital</strong><span>o PDF com os contratos</span></li>
        <li><strong>FGTS</strong><span>extrato e print do saldo no aplicativo</span></li>
      </ul>
      <p>Casal na mesma ficha? Envie os documentos dos dois juntos. Cliente separado, leitura separada.</p>
      <a class="botao contorno pequeno" href="${TUTORIAIS}#video-5">Ver o tutorial</a>
      <button type="button" class="botao contorno pequeno" data-copiar-link hidden>Copiar link para corretores</button>
    </aside>
    <div class="cd-resultado" data-resultado hidden></div>
    <p class="nota cd-aviso">Os arquivos são enviados por conexão segura ao leitor da Vitrya só para esta leitura e não ficam guardados. A leitura é feita por inteligência artificial e pode errar: confira cada campo com o documento. O leitor não decide aprovação nem direito a subsídio.</p>
  </form>
</div>
${rodape().replace('<script type="module" src="/assets/js/app.js"></script>', '<script type="module" src="/assets/js/app.js"></script>\n<script type="module" src="/assets/js/cadastro-app.js"></script>')}`.replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"');
}

// ── Tutoriais do gerador de fluxo (dados fictícios) ───────────────────────
const TUTORIAIS = `${FLUXO}tutoriais/`;
function paginaTutoriais() {
  // O exemplo sai do mesmo motor do gerador, para o tutorial nunca mostrar conta diferente da ferramenta.
  const ex = calcularFluxo({
    nome: 'Maria Aparecida da Silva', imovel: 210000, aprovado: 165000, prestacao: 895.4, prazo: 420, tabela: 'PRICE',
    subFederal: 5200, subEstadual: 25000, subMunicipal: 7500, fgts: 0, documentacao: 6000, plano: 'sinal60', fiador: false,
  });
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const lido = (rotulo, valor) => `<div class="campo"><label>${rotulo}</label><input type="text" class="lido" value="${valor}" readonly tabindex="-1"></div>`;
  const aula = (n, id, titulo, tempo, corpo) => `
  <section class="aula" id="${id}">
    <header><b>${n}</b><div><h2>${titulo}</h2><span>${tempo}</span></div></header>
    ${corpo}
  </section>`;
  return `${cabeca({ titulo: 'Vitrya | Tutoriais do gerador', descricao: 'Passo a passo: como simular, gerar o fluxo de pagamento e fazer o pré-cadastro do Residencial Águas do Cerrado.', caminho: TUTORIAIS })}
${abas(TUTORIAIS)}
<div class="miolo fluxo tutoriais">
  <span class="sobre">Ferramentas do corretor</span>
  <h1>Tutoriais em vídeo</h1>
  <p class="guia">Seis vídeos curtos, mostrando na tela como simular, gerar o fluxo de pagamento, fazer o pré-cadastro da Ilha e gerar o MO. Os exemplos usam <strong>dados fictícios</strong>.</p>
  <p><a class="botao primario" href="${FLUXO}">Gerar fluxo: enviar o print</a></p>
  <div class="videos">
    ${[
      ['Como simular no site', 'Simulação', '42 segundos'],
      ['Gerar o fluxo a partir do print', 'Fluxo de pagamento', '45 segundos'],
      ['Conferir os valores e o MT PAR', 'Fluxo de pagamento', '52 segundos'],
      ['Forma de pagamento e envio', 'Fluxo de pagamento', '51 segundos'],
      ['Cadastro Ilha: dos documentos ao MO', 'Pré-cadastro', '1 minuto e 20'],
      ['Gerar MO só com nome e CPF', 'MO', '1 minuto'],
    ].map(([t, quem, tempo], i) => `<figure class="video" id="video-${i + 1}">
      <video controls preload="none" playsinline poster="/assets/video/tutorial-${i + 1}.jpg" aria-label="Tutorial ${i + 1}: ${t}">
        <source src="/assets/video/tutorial-${i + 1}.mp4" type="video/mp4">
      </video>
      <figcaption><b>${i + 1}. ${t}</b><span>${quem} · ${tempo}</span></figcaption>
    </figure>`).join('\n    ')}
  </div>
  <h2 class="escrito">Passo a passo por escrito</h2>
  <p class="guia">O mesmo conteúdo dos vídeos 2 a 4, para consultar na hora do atendimento.</p>
  <nav class="indice" aria-label="Tutoriais">
    <a href="#print">1. Enviar o print</a>
    <a href="#conferir">2. Conferir os valores</a>
    <a href="#mtpar">3. MT PAR pela renda</a>
    <a href="#plano">4. Escolher a forma de pagamento</a>
    <a href="#enviar">5. Enviar ao cliente</a>
    <a href="#problemas">Se algo não der certo</a>
  </nav>
  <p><a class="botao primario" href="${FLUXO}">Abrir o gerador de fluxo</a></p>
${aula(1, 'print', 'Enviar o print do pré-cadastro', '1 minuto', `
    <ol class="etapas">
      <li>No sistema, abra o <strong>pré-cadastro do cliente aprovado</strong> e tire um print da tela inteira dos valores: valor aprovado, prestação, subsídios, renda e os campos adicionais (MT PAR e terreno).</li>
      <li>No gerador, toque em <strong>Enviar print do pré-cadastro</strong>. No computador também dá para arrastar a imagem ou colar com <kbd>Ctrl</kbd>+<kbd>V</kbd>.</li>
      <li>Quer o nome preenchido sozinho? Envie junto o print da tela <strong>Dados do cliente</strong>. Se preferir, digite o nome depois.</li>
      <li>Aguarde a mensagem <em>Lendo o print…</em> terminar. Na primeira vez demora um pouco mais.</li>
    </ol>
    <div class="exemplo" aria-label="Exemplo da área de envio">
      <div class="zona"><strong>Enviar print do pré-cadastro</strong><span>Toque para escolher, arraste a imagem ou cole com Ctrl+V. Pode enviar os dois prints (Pré-cadastro e Dados do Cliente).</span></div>
    </div>
    <p class="dica"><strong>O print fica no seu aparelho.</strong> A leitura acontece no navegador e nenhum dado do cliente é enviado ao site.</p>`)}
${aula(2, 'conferir', 'Conferir os valores lidos', '1 minuto', `
    <ol class="etapas">
      <li>Os campos que o gerador conseguiu ler ficam com a <strong>borda verde</strong>. O aviso acima deles diz quantos foram lidos.</li>
      <li>Compare <strong>cada valor com o print</strong>, um por um. A leitura de imagem pode errar um número; o responsável pela conferência é você.</li>
      <li>Corrija o que estiver diferente e preencha o que ficou em branco.</li>
      <li><strong>Valor do imóvel</strong> (R$ 210.000,00) e <strong>Documentação e taxas</strong> (R$ 6.000,00) já vêm preenchidos com o padrão do empreendimento. Só altere se a condição do cliente for outra.</li>
      <li>O <strong>FGTS</strong> é só informativo: ele aparece na conta do banco e não gera abatimento extra na entrada.</li>
    </ol>
    <div class="exemplo" aria-label="Exemplo dos campos preenchidos">
      <p class="estado" data-tipo="ok">Li 8 campos: nome, valor aprovado, parcela, prazo, renda, subsídio federal, MT PAR e terreno. Confira com o print.</p>
      <div class="campos">
        ${lido('Valor aprovado pelo banco (R$)', '165.000,00')}
        ${lido('Parcela do financiamento (R$)', '895,40')}
        ${lido('Renda familiar bruta (R$)', '3.100,00')}
        ${lido('Subsídio federal (R$)', '5.200,00')}
        ${lido('MT PAR (R$), pela faixa de renda', '25.000,00')}
        ${lido('Subsídio municipal, terreno (R$)', '7.500,00')}
      </div>
    </div>`)}
${aula(3, 'mtpar', 'MT PAR: vale a faixa de renda', '1 minuto', `
    <p>O gerador <strong>não copia</strong> o campo MT PAR do sistema. Ele lê a <strong>renda familiar bruta</strong> e aplica a faixa:</p>
    <table class="faixas">
      <thead><tr><th>Faixa</th><th>Renda familiar bruta</th><th>MT PAR</th></tr></thead>
      <tbody>
        <tr><td>1</td><td>até R$ 3.200,00</td><td>R$ 25.000,00</td></tr>
        <tr><td>2</td><td>até R$ 5.000,00</td><td>R$ 20.000,00</td></tr>
        <tr><td>3</td><td>até R$ 9.600,00</td><td>R$ 10.000,00</td></tr>
        <tr><td>4</td><td>até R$ 13.000,00</td><td>R$ 8.000,00</td></tr>
      </tbody>
    </table>
    <ol class="etapas">
      <li>Se você corrigir a renda, o MT PAR <strong>muda junto</strong>.</li>
      <li>Aviso amarelo dizendo que o sistema mostra outro valor? Vale a faixa de renda. Avise o responsável para acertar o cadastro.</li>
      <li>Renda acima de R$ 13.000,00: o gerador não preenche o MT PAR. Confirme com o comercial antes de enviar.</li>
    </ol>
    <div class="exemplo" aria-label="Exemplo de aviso">
      <p class="estado" data-tipo="aviso">MT PAR definido pela renda: Faixa 1, R$ 25.000,00. O sistema mostra R$ 20.000,00; vale a faixa de renda.</p>
    </div>`)}
${aula(4, 'plano', 'Escolher a forma de pagamento da entrada', '1 minuto', `
    <ol class="etapas">
      <li><strong>Sinal de R$ 1.000 + até 60 parcelas</strong>: a opção padrão.</li>
      <li><strong>Sem sinal, em até 18 parcelas</strong>: tudo pago durante a obra.</li>
      <li><strong>Sem sinal, em até 60 parcelas</strong>: 18 durante a obra e até 42 depois.</li>
      <li><strong>Mostrar as três opções</strong>: o texto sai com as três, para o cliente escolher.</li>
    </ol>
    <p>A parcela da entrada nunca fica abaixo de <strong>R$ 350,00</strong>. Por isso o número de parcelas pode sair menor que o máximo: o gerador calcula sozinho.</p>
    <p class="dica"><strong>Fiador e INCC + 1%:</strong> marque a caixa somente se essas regras valerem para este cliente. Desmarcada, o texto não fala em fiador.</p>`)}
${aula(5, 'enviar', 'Gerar e enviar ao cliente', '1 minuto', `
    <ol class="etapas">
      <li>Toque em <strong>Gerar fluxo de pagamento</strong>. Aparecem o resumo em números e o texto pronto.</li>
      <li>Leia o texto inteiro antes de enviar.</li>
      <li><strong>Enviar no WhatsApp</strong> abre o seu WhatsApp com o texto já escrito: você escolhe o contato e envia.</li>
      <li><strong>Copiar texto</strong> serve para colar em outro lugar.</li>
      <li><strong>Gerar PDF da condição</strong> monta a folha com a marca da Vitrya e do Águas do Cerrado, para salvar ou imprimir.</li>
    </ol>
    <div class="exemplo" aria-label="Exemplo do resultado">
      <dl class="numeros">${ex.resumo.slice(0, 4).map(([r, v]) => `<div><dt>${r}</dt><dd>R$ ${brl(v)}</dd></div>`).join('')}</dl>
      <pre class="mensagem">${esc(ex.texto)}</pre>
    </div>`)}
${aula('?', 'problemas', 'Se algo não der certo', 'consulta rápida', `
    <dl class="socorro">
      <dt>O gerador não leu o print, ou leu poucos campos</dt>
      <dd>Tire o print com a tela inteira, sem cortar os títulos dos campos e sem zoom baixo demais. Foto da tela do computador tirada com o celular costuma falhar: prefira a captura de tela.</dd>
      <dt>Continua sem ler</dt>
      <dd>Abra <em>Prefere colar o texto copiado do sistema?</em>, cole o texto da tela e toque em <strong>Ler dados do texto</strong>. Ou digite os valores direto nos campos.</dd>
      <dt>Apareceu um aviso laranja ao gerar</dt>
      <dd>Falta um valor obrigatório ou a conta não fecha. O aviso diz qual campo conferir.</dd>
      <dt>O selo mostra "Confirmar" no lugar de "Aprovado"</dt>
      <dd>Algum ponto precisa de confirmação com o responsável comercial antes do envio, como um saldo abaixo da parcela mínima.</dd>
      <dt>Preciso começar outro cliente</dt>
      <dd>Toque em <strong>Limpar</strong>. Nada fica guardado do cliente anterior.</dd>
    </dl>`)}
  <p><a class="botao primario" href="${FLUXO}">Abrir o gerador de fluxo</a></p>
  <p class="nota">Use somente com aprovação comprovada. Os nomes e valores desta página são exemplos fictícios.</p>
</div>
${rodape()}`.replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"');
}

// ── Condomínio 4: maquete 3D ───────────────────────────────────────────────
function paginaCond4() {
  const total = (k) => BLOCOS.reduce((t, b) => t + (face(b.n, 1) === k ? 16 : 0) + (face(b.n, 5) === k ? 16 : 0), 0);
  const ordem = ['nascente', 'poente', 'norte', 'sul'];
  const lista = (ns) => ns.length > 1 ? `${ns.slice(0, -1).join(', ')} e ${ns.at(-1)}` : String(ns[0]);
  const onde = (k) => [[1, '01 a 04'], [5, '05 a 08']].map(([f, t]) => [BLOCOS.filter((b) => face(b.n, f) === k).map((b) => b.n), t]).filter(([n]) => n.length)
    .map(([n, t]) => `<li><b>Blocos ${lista(n)}</b><span>finais ${t}</span></li>`).join('');
  const resumo = {
    nascente: 'Sol da manhã e sombra a tarde toda.', poente: 'Manhã na sombra e sol do meio-dia ao fim da tarde.',
    norte: 'Sol o dia inteiro no inverno e quase nenhum no alto verão.', sul: 'Sombra no inverno e sol alto no verão.',
  };
  const selo = (k) => `<span class="c4-face" style="--c:${FACES[k].cor}">${FACES[k].curto}</span>`;
  const descricao = 'Maquete 3D do Condomínio 4 do Águas do Cerrado, em Lucas do Rio Verde: gire, escolha o bloco e veja a posição do sol em cada um dos 448 apartamentos.';
  return `${cabeca({ titulo: 'Vitrya | Condomínio 4 do Águas do Cerrado em 3D', descricao, caminho: COND4, imagem: '/assets/img/cond4-og.jpg' })}
<div data-c4>
<section class="c4-visor" data-c4-visor aria-label="Maquete interativa">
  <div class="c4-palco" data-c4-palco>
    <div class="c4-rotulos" data-c4-rotulos></div>
    <div class="c4-cab"><h1>Condomínio 4</h1><p>Residencial Águas do Cerrado</p></div>
    <div class="c4-modos" data-c4-modos role="group" aria-label="Cores da maquete" hidden><button type="button" data-modo="sol" aria-pressed="true">Posição do sol</button><button type="button" data-modo="disp" aria-pressed="false">Disponibilidade</button></div>
    <p class="c4-legenda"><span>Disponível</span><span class="ind">Indisponível</span></p>
    <p class="c4-carrega">Montando a maquete…</p>
    <p class="c4-aviso3d">Este aparelho não abriu a maquete 3D. Escolha o bloco e o apartamento no painel: as informações do sol são as mesmas.</p>
    <p class="c4-mini" data-c4-mini hidden></p>
    <div class="c4-lateral">
      <span class="c4-bussola" role="img" aria-label="Bússola"><svg data-c4-agulha viewBox="0 0 48 48" aria-hidden="true"><path d="M24 7l6 17H18z" fill="#f45d1c"/><path d="M24 41l6-17H18z" fill="#9fb0cb"/><text x="24" y="22" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">N</text></svg></span>
      <button type="button" data-zoom="0.75" aria-label="Aproximar">+</button>
      <button type="button" data-zoom="1.33" aria-label="Afastar">−</button>
      <button type="button" data-c4-cheia aria-label="Tela cheia"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
    </div>
    <div class="c4-vistas" role="group" aria-label="Pontos de vista"><button type="button" data-vista="aerea">Aérea</button><button type="button" data-vista="planta">De cima</button><button type="button" data-vista="entrada">Portaria</button><button type="button" data-vista="praca">Praça</button></div>
  </div>
  <div class="c4-tempo">
    <div class="c4-linha"><output class="c4-hora" data-c4-hora>08:30</output><input type="range" data-c4-range min="4.5" max="19.5" step="0.05" value="8.5" aria-label="Hora do dia"><button type="button" class="c4-play" data-c4-tocar aria-pressed="false">Passar o dia</button></div>
    <p class="c4-frase" data-c4-frase></p>
    <div class="c4-dias" role="group" aria-label="Época do ano"><button type="button" data-dia="hoje" aria-pressed="true">Hoje</button><button type="button" data-dia="12-21" aria-pressed="false">Verão</button><button type="button" data-dia="03-20" aria-pressed="false">Outono</button><button type="button" data-dia="06-21" aria-pressed="false">Inverno</button><input type="date" data-c4-data aria-label="Escolher data"><label><input type="checkbox" data-c4-cores> Cores do sol</label></div>
  </div>
  <aside class="c4-painel" aria-label="Escolher apartamento">
    <div class="c4-situacao" data-c4-situacao hidden><strong data-c4-livres></strong><span data-c4-quando></span><span class="c4-leg">Indisponíveis</span><div class="c4-lista" data-c4-lista></div><span>Muda todo dia. Confirme com o corretor antes de reservar. <a href="#mapa">Ver o mapa completo</a></span></div>
    <h2>Posição do sol</h2>
    <div class="c4-filtros">${ordem.map((k) => `<button type="button" data-filtro="${k}" aria-pressed="false" style="--c:${FACES[k].cor}"><b>${FACES[k].curto}</b><small>${total(k)} aptos</small><i aria-hidden="true"></i></button>`).join('')}</div>
    <h2>Bloco</h2>
    <div class="c4-blocos">${BLOCOS.map((b) => `<button type="button" data-bloco="${b.n}" aria-pressed="false" aria-label="Bloco ${b.n}">${b.n}</button>`).join('')}</div>
    <p class="c4-dica" data-c4-dica>Toque em um bloco aqui ou direto na maquete para ver os apartamentos.</p>
    <div data-c4-bloco hidden>
      <div class="c4-topo-bloco"><div><h2 data-c4-titulo></h2><p class="c4-resto" data-c4-resto></p></div><button type="button" data-c4-voltar>Ver todos</button></div>
      <div class="c4-andares" role="group" aria-label="Pavimento">${[1, 2, 3, 4].map((a) => `<button type="button" data-andar="${a}" aria-pressed="${a === 1}">${a}º</button>`).join('')}</div>
      <div class="c4-planta" data-c4-planta></div>
      <div class="c4-ficha" data-c4-ficha aria-live="polite" hidden></div>
    </div>
  </aside>
</section>
</div>
<section class="secao" id="mapa" data-c4-secmapa hidden>
  <div class="faixa">
    <div class="cabecalho"><span class="sobre">Mapa de disponibilidade</span><h2>Veja o que ainda está livre</h2>
    <p>Conferido em <span data-c4-quando2></span>. Toque em um apartamento para ver na maquete.</p><p class="c4-legenda fixa"><span>Disponível</span><span class="ind">Indisponível</span></p></div>
    <div class="c4-mapa" data-c4-mapa></div>
  </div>
</section>
<section class="secao branca">
  <div class="faixa">
    <div class="cabecalho"><span class="sobre">Sol em cada apartamento</span><h2>Nascente, poente, norte ou sul</h2>
    <p>Os blocos 6, 9, 10 e 11 têm apartamentos de sol nascente e de sol poente. Nos outros dez, as janelas olham para o norte ou para o sul.</p></div>
    <div class="c4-cartoes">${ordem.map((k) => `<article style="--c:${FACES[k].cor}"><h3>${FACES[k].nome}</h3><p>${resumo[k]}</p><ul>${onde(k)}</ul><p class="c4-total">${total(k)} apartamentos</p></article>`).join('')}</div>
    <div class="c4-rolagem"><table class="c4-tabela"><caption>Posição do sol por bloco. O final vale para os quatro pavimentos: final 05 é o 105, 205, 305 e 405.</caption>
      <thead><tr><th scope="col">Bloco</th><th scope="col">Módulo</th><th scope="col">Finais 01 a 04</th><th scope="col">Finais 05 a 08</th></tr></thead>
      <tbody>${BLOCOS.map((b) => `<tr><th scope="row"><a href="#bloco-${b.n}">Bloco ${b.n}</a></th><td>${modulo(b.n)}</td><td>${selo(face(b.n, 1))}</td><td>${selo(face(b.n, 5))}</td></tr>`).join('')}</tbody></table></div>
    <p class="c4-nota">Horários calculados para Lucas do Rio Verde, considerando só a direção da fachada. A sombra de prédios vizinhos, árvores e beirais pode mudar o resultado.</p>
  </div>
</section>
<section class="secao">
  <div class="faixa c4-info">
    <div><span class="sobre">O condomínio</span><h2>448 apartamentos em 14 blocos</h2>
      <dl><div><dt>Valor</dt><dd>R$ 210.000,00 em qualquer andar</dd></div>
      <div data-ate="2026-12-31"><dt>Entrada</dt><dd>Sinal zero até 31/12/2026</dd></div>
      <div><dt>Funcionário MBRF</dt><dd>Desconto exclusivo de R$ 5.000,00 para registrados</dd></div>
      <div><dt>Módulo 1</dt><dd>Blocos 1, 2, 3, 4, 5, 6 e 9</dd></div><div><dt>Módulo 2</dt><dd>Blocos 7, 8, 10, 11, 12, 13 e 14</dd></div>
      <div><dt>Lazer</dt><dd>7 playgrounds, 5 quiosques e 2 salões de festa</dd></div><div><dt>Acesso</dt><dd>Portaria individualizada</dd></div></dl>
      <p class="c4-acoes"><a class="botao primario" href="/aguas-do-cerrado/#simulador">Simular a compra</a><a class="botao whats" href="${zap('Olá, Anderson! Vi a maquete do Condomínio 4 do Águas do Cerrado e quero saber mais.')}" target="_blank" rel="noopener">Falar com a Vitrya</a></p>
      <p class="c4-nota">Valores e condições podem mudar sem aviso. Consulte a disponibilidade da unidade.</p></div>
    <figure><a href="/assets/img/cond4-planta.webp" target="_blank" rel="noopener"><img src="/assets/img/cond4-planta.webp" alt="Implantação do Condomínio 4 com os 14 blocos, garagens e áreas de lazer" width="2400" height="2088" loading="lazy"></a><figcaption>Implantação da Construtora Ilha. Toque para ampliar e ver as vagas. A maquete é ilustrativa e não mostra os prédios dos outros condomínios.</figcaption></figure>
  </div>
</section>
<script type="module">document.querySelectorAll('[data-ate]').forEach((e) => { if (new Date() > new Date(e.dataset.ate + 'T23:59:59-04:00')) e.remove(); });</script>
<script type="module" src="/assets/js/cond4.js"></script>
${rodape()}`;
}


// ── Parque Primavera: maquete 3D ──────────────────────────────────────────
function paginaPP() {
  const { BLOCOS: PB, FACES: PF, face: pface, fase } = PPD;
  const ordem = ['manha', 'tarde'], lista = (ns) => ns.length > 1 ? `${ns.slice(0, -1).join(', ')} e ${ns.at(-1)}` : String(ns[0]);
  const finais = (lado, k) => [1, 2, 3, 4].filter((f) => PPD.POS[lado][f][1] === (k === 'tarde' ? 0 : 1)).map((f) => '0' + f).join(' e ');
  const esq = PB.filter((b) => b.lado !== 'dir').map((b) => b.n), dir = PB.filter((b) => b.lado === 'dir').map((b) => b.n);
  const resumo = { manha: 'Sol da manhã e sombra à tarde, o período mais quente do dia.', tarde: 'Manhã na sombra e sol do meio-dia ao fim da tarde. No inverno, o sol entra já no meio da manhã.' };
  const onde = (k) => `<li><b>Blocos ${lista(esq)}</b><span>finais ${finais('esq', k)}</span></li><li><b>Blocos ${lista(dir)}</b><span>finais ${finais('dir', k)}</span></li>`;
  const selo = (k) => `<span class="c4-face" style="--c:${PF[k].cor}">${PF[k].curto}</span>`;
  const descricao = 'Maquete 3D do Parque Primavera, da ViaSul, em Lucas do Rio Verde: gire, escolha o bloco e veja se o apartamento tem sol da manhã ou sol da tarde.';
  return `${cabeca({ titulo: 'Vitrya | Parque Primavera em 3D: sol da manhã ou da tarde', descricao, caminho: PP, imagem: '/assets/img/pp-capa.webp' })}
<div data-c4 class="pp">
<section class="c4-visor" data-c4-visor aria-label="Maquete interativa">
  <div class="c4-palco" data-c4-palco>
    <div class="c4-rotulos" data-c4-rotulos></div>
    <div class="c4-cab"><h1>Parque Primavera</h1><p>ViaSul · Lucas do Rio Verde</p></div>
    <div class="c4-modos" data-c4-modos role="group" aria-label="Cores da maquete" hidden><button type="button" data-modo="sol" aria-pressed="true">Posição do sol</button><button type="button" data-modo="disp" aria-pressed="false">Disponibilidade</button></div>
    <p class="c4-legenda"><span>Disponível</span><span class="ind">Indisponível</span></p>
    <p class="c4-carrega">Montando a maquete…</p>
    <p class="c4-aviso3d">Este aparelho não abriu a maquete 3D. Escolha o bloco e o apartamento no painel: as informações do sol são as mesmas.</p>
    <p class="c4-mini" data-c4-mini hidden></p>
    <div class="c4-lateral">
      <span class="c4-bussola" role="img" aria-label="Bússola"><svg data-c4-agulha viewBox="0 0 48 48" aria-hidden="true"><path d="M24 7l6 17H18z" fill="#f45d1c"/><path d="M24 41l6-17H18z" fill="#9fb0cb"/><text x="24" y="22" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">N</text></svg></span>
      <button type="button" data-zoom="0.75" aria-label="Aproximar">+</button>
      <button type="button" data-zoom="1.33" aria-label="Afastar">−</button>
      <button type="button" data-c4-cheia aria-label="Tela cheia"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
    </div>
    <div class="c4-vistas" role="group" aria-label="Pontos de vista"><button type="button" data-vista="aerea">Aérea</button><button type="button" data-vista="planta">De cima</button><button type="button" data-vista="entrada">Guarita</button><button type="button" data-vista="praca">Lazer</button></div>
  </div>
  <div class="c4-tempo">
    <div class="c4-linha"><output class="c4-hora" data-c4-hora>08:30</output><input type="range" data-c4-range min="4.5" max="19.5" step="0.05" value="8.5" aria-label="Hora do dia"><button type="button" class="c4-play" data-c4-tocar aria-pressed="false">Passar o dia</button></div>
    <p class="c4-frase" data-c4-frase></p>
    <div class="c4-dias" role="group" aria-label="Época do ano"><button type="button" data-dia="hoje" aria-pressed="true">Hoje</button><button type="button" data-dia="12-21" aria-pressed="false">Verão</button><button type="button" data-dia="03-20" aria-pressed="false">Outono</button><button type="button" data-dia="06-21" aria-pressed="false">Inverno</button><input type="date" data-c4-data aria-label="Escolher data"><label><input type="checkbox" data-c4-cores> Cores do sol</label></div>
  </div>
  <aside class="c4-painel" aria-label="Escolher apartamento">
    <div class="c4-situacao" data-c4-situacao hidden><strong data-c4-livres></strong><span data-c4-quando></span><span class="c4-leg livre">Disponíveis</span><div class="c4-lista" data-c4-lista></div><span>Muda todo dia. Confirme no espelho de vendas antes de reservar. <a href="#mapa">Ver o mapa completo</a></span></div>
    <h2>Posição do sol</h2>
    <div class="c4-filtros">${ordem.map((k) => `<button type="button" data-filtro="${k}" aria-pressed="false" style="--c:${PF[k].cor}"><b>${PF[k].nome}</b><small>224 aptos</small><i aria-hidden="true"></i></button>`).join('')}</div>
    <h2>Bloco</h2>
    <div class="c4-blocos">${PB.map((b) => `<button type="button" data-bloco="${b.n}" aria-pressed="false" aria-label="Bloco ${b.n}">${b.n}</button>`).join('')}</div>
    <p class="c4-dica" data-c4-dica>Toque em um bloco aqui ou direto na maquete para ver os apartamentos.</p>
    <div data-c4-bloco hidden>
      <div class="c4-topo-bloco"><div><h2 data-c4-titulo></h2><p class="c4-resto" data-c4-resto></p></div><button type="button" data-c4-voltar>Ver todos</button></div>
      <div class="c4-andares" role="group" aria-label="Pavimento">${[1, 2, 3, 4].map((a) => `<button type="button" data-andar="${a}" aria-pressed="${a === 1}">${a === 1 ? 'Térreo' : a + 'º'}</button>`).join('')}</div>
      <div class="c4-planta" data-c4-planta></div>
      <div class="c4-ficha" data-c4-ficha aria-live="polite" hidden></div>
    </div>
  </aside>
</section>
</div>
<section class="secao" id="mapa" data-c4-secmapa hidden>
  <div class="faixa">
    <div class="cabecalho"><span class="sobre">Espelho de vendas</span><h2>Veja o que ainda está livre</h2>
    <p>Conferido em <span data-c4-quando2></span> no espelho da ViaSul. Toque em um apartamento para ver na maquete.</p><p class="c4-legenda fixa"><span>Disponível</span><span class="ind">Indisponível</span></p></div>
    <div class="c4-mapa pp-mapa" data-c4-mapa></div>
  </div>
</section>
<section class="secao branca">
  <div class="faixa">
    <div class="cabecalho"><span class="sobre">Sol em cada apartamento</span><h2>Manhã ou tarde</h2>
    <p>Os prédios ficam em fileiras de frente para o noroeste e para o sudeste. Em cada andar, dois apartamentos pegam o sol da manhã e dois pegam o sol da tarde.</p></div>
    <div class="c4-cartoes">${ordem.map((k) => `<article style="--c:${PF[k].cor}"><h3>${PF[k].nome}</h3><p>${resumo[k]}</p><ul>${onde(k)}</ul><p class="c4-total">224 apartamentos, janelas para o ${PF[k].olha}</p></article>`).join('')}</div>
    <div class="c4-rolagem"><table class="c4-tabela"><caption>Posição do sol por bloco. O final vale para os quatro pavimentos: final 02 é o 102, 202, 302 e 402.</caption>
      <thead><tr><th scope="col">Bloco</th><th scope="col">Fase</th>${[1, 2, 3, 4].map((f) => `<th scope="col">Final 0${f}</th>`).join('')}</tr></thead>
      <tbody>${PB.map((b) => `<tr><th scope="row"><a href="#bloco-${b.n}">Bloco ${b.n}</a></th><td>${fase(b.n)}ª</td>${[1, 2, 3, 4].map((f) => `<td>${selo(pface(b.n, f))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="c4-nota">Horários calculados para Lucas do Rio Verde, considerando só a direção da fachada. A sombra de prédios vizinhos, árvores e beirais pode mudar o resultado. Posição dos apartamentos conforme a implantação do book da ViaSul.</p>
  </div>
</section>
<section class="secao">
  <div class="faixa c4-info">
    <div><span class="sobre">O condomínio</span><h2>448 apartamentos em 28 blocos</h2>
      <dl><div><dt>Apartamentos</dt><dd>2 quartos, planta tipo com 50,06 m² de área privativa</dd></div>
      <div><dt>Prédios</dt><dd>Térreo e 3 pavimentos, 4 apartamentos por andar</dd></div>
      <div><dt>1ª fase</dt><dd>Blocos 1 ao 11</dd></div><div><dt>2ª fase</dt><dd>Blocos 12 ao 20</dd></div><div><dt>3ª fase</dt><dd>Blocos 21 ao 28</dd></div>
      <div><dt>Lazer</dt><dd>Piscinas, quadra, área gourmet com churrasqueira, playground, espaço pet e espaço zen</dd></div><div><dt>Endereço</dt><dd>Avenida Chile, Parque dos Buritis</dd></div></dl>
      <p class="c4-acoes"><a class="botao primario" href="/parque-primavera/#simulador">Simular a compra</a><a class="botao whats" href="${zap('Olá, Anderson! Vi a maquete do Parque Primavera e quero saber mais.')}" target="_blank" rel="noopener">Falar com a Vitrya</a></p>
      <p class="c4-nota">Valores e condições podem mudar sem aviso. Consulte a disponibilidade da unidade.</p></div>
    <figure><a href="/assets/img/pp-implantacao.webp" target="_blank" rel="noopener"><img src="/assets/img/pp-implantacao.webp" alt="Implantação do Parque Primavera com os 28 blocos, vagas e áreas de lazer" width="874" height="1240" loading="lazy"></a><figcaption>Implantação do book da ViaSul. Toque para ampliar. A maquete é ilustrativa. O entorno é desenhado e aproximado.</figcaption></figure>
  </div>
</section>
<script type="module" src="/assets/js/pp3d.js"></script>
${rodape()}`;
}

// ── Casas prontas (página de destino do anúncio da Meta, dez/2026) ────────
// WhatsApp 0040 (o mesmo do Águas). A mensagem fala em "casas prontas" e não cita o Águas,
// para a IA do Águas não tratar o cliente como pré-cadastro do Águas.
const CASAS_ZAP = '5565943000040';
const CASAS = [
  { cod: '517', preco: 'R$ 260 mil', bairro: 'Jaime Seiti Fujii', titulo: 'Casa 2 quartos', itens: ['2 quartos e 1 banheiro', 'Terreno de 250 m² com quintal amplo', 'Perto de escola, mercado e farmácia'] },
  { cod: '345', preco: 'R$ 290 mil', bairro: 'Vida Nova', titulo: 'Casa no Vida Nova', itens: ['2 quartos e 1 banheiro', 'Terreno de 250 m²', 'Rua tranquila em bairro planejado'] },
  { cod: '457', preco: 'R$ 300 mil', bairro: 'Jaime Seiti Fujii', titulo: 'Pronta para morar', itens: ['2 quartos e 1 banheiro', 'Terreno de 256 m²', 'Localização tranquila'] },
  { cod: '532', preco: 'R$ 300 mil', bairro: 'Jardim Primaveras', titulo: 'Casa com garagem', itens: ['2 quartos, sala separada da cozinha', 'Cerca de 70 m² em terreno de 250 m²', 'Toda murada; aceita veículo na negociação'] },
  { cod: '510', preco: 'R$ 350 mil', bairro: 'Jardim Primaveras', titulo: 'Casa reformada', itens: ['2 quartos, sala e cozinha conjugadas', 'Terreno de 250 m², murado', 'Escriturada e averbada, desocupada'] },
];
const CASAS_URL = '/casas-prontas/';
const zapCasa = (t) => `https://wa.me/${CASAS_ZAP}?text=${encodeURIComponent(t)}`;
function paginaCasas() {
  const cartoes = CASAS.map((c) => `<article class="cp-casa">
      <img src="/assets/img/casas/casa-${c.cod}.webp" alt="${c.titulo}, ${c.bairro}, ${SITE.cidade}" width="960" height="720" loading="lazy">
      <div class="cp-corpo">
        <p class="cp-bairro">${c.bairro}</p>
        <h2>${c.titulo}</h2>
        <p class="cp-preco">${c.preco}</p>
        <ul>${c.itens.map((i) => `<li>${i}</li>`).join('')}</ul>
        <div class="cp-acoes">
          <a class="botao primario" href="${zapCasa(`Oi! Vi o anúncio das casas prontas da Vitrya e quero visitar a casa ${c.cod} (${c.preco}, ${c.bairro}).`)}" rel="noopener">Quero visitar</a>
          <a class="botao claro" href="${PORTAL}imovel/COD-000${c.cod}" target="_blank" rel="noopener">Ver todas as fotos</a>
        </div>
      </div>
    </article>`).join('\n    ');
  return `${cabeca({ titulo: 'Vitrya | Casas prontas em Lucas do Rio Verde', descricao: 'Casas prontas para morar em Lucas do Rio Verde, de R$ 260 mil a R$ 350 mil. Fale com a Vitrya no WhatsApp e agende a visita.', caminho: CASAS_URL, imagem: '/assets/img/casas/casa-517.webp' }).replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"')}
<style>
.cp-topo { background: var(--azul-noite); color: #fff; padding: 40px 0 32px; }
.cp-topo h1 { font-size: clamp(1.8rem, 5vw, 2.6rem); letter-spacing: -0.035em; line-height: 1.1; margin: 0 0 10px; }
.cp-topo p { margin: 0 0 18px; opacity: .9; max-width: 36em; }
.cp-lista { display: grid; gap: 20px; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); }
.cp-casa { background: #fff; border-radius: 18px; overflow: hidden; box-shadow: 0 10px 30px -18px rgba(6,38,79,.45); display: flex; flex-direction: column; }
.cp-casa img { width: 100%; height: auto; aspect-ratio: 4/3; object-fit: cover; display: block; }
.cp-corpo { padding: 16px 18px 20px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.cp-corpo h2 { margin: 0; font-size: 1.25rem; letter-spacing: -0.02em; }
.cp-bairro { margin: 0; color: var(--tinta-suave); font-size: .92rem; }
.cp-preco { margin: 0; font-size: 1.7rem; font-weight: 800; color: var(--laranja-forte); letter-spacing: -0.03em; }
.cp-corpo ul { margin: 4px 0 12px; padding-left: 18px; }
.cp-acoes { margin-top: auto; display: grid; gap: 8px; }
.cp-nota { color: var(--tinta-suave); font-size: .9rem; margin-top: 20px; }
</style>
<section class="cp-topo">
  <div class="faixa">
    <h1>Casas prontas em ${SITE.cidade}</h1>
    <p>Escolha a casa e toque em "Quero visitar". A conversa abre no WhatsApp da Vitrya para combinar o dia da visita.</p>
    <a class="botao primario" href="${zapCasa('Oi! Vi o anúncio das casas prontas da Vitrya e quero agendar uma visita.')}" rel="noopener">Chamar no WhatsApp</a>
  </div>
</section>
<section class="secao">
  <div class="faixa">
    <div class="cp-lista">
    ${cartoes}
    </div>
    <p class="cp-nota">Valores e disponibilidade sujeitos a confirmação no atendimento.</p>
  </div>
</section>
${rodape()}`;
}

// ── Escrita ───────────────────────────────────────────────────────────────
function gravar(caminho, conteudo) {
  const destino = join(PUBLIC, caminho);
  mkdirSync(dirname(destino), { recursive: true });
  if (BASE && caminho.endsWith('.html')) conteudo = conteudo.replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}/`);
  if (caminho.endsWith('.html')) conteudo = conteudo.replace(/(\/assets\/(?:css\/(?:site|home)\.css|js\/(?:cond4|pp3d|home)\.js))"/g, (_, a) => `${a}?v=${createHash('sha1').update(readFileSync(join(PUBLIC, a))).digest('hex').slice(0, 8)}"`);
  writeFileSync(destino, conteudo);
  console.log('ok', caminho, `${(Buffer.byteLength(conteudo) / 1024).toFixed(1)} kB`);
}

gravar('index.html', inicio);
for (const e of EMP) gravar(`${e.slug}/index.html`, paginaEmp(e));
gravar('aguas-do-cerrado/condominio-4/index.html', paginaCond4());
gravar('parque-primavera/maquete/index.html', paginaPP());
gravar('privacidade/index.html', privacidade);
gravar('fluxo-aguas-do-cerrado/index.html', paginaFluxo());
gravar('fluxo-aguas-do-cerrado/tutoriais/index.html', paginaTutoriais());
gravar('cadastro-ilha/index.html', paginaCadastro());
gravar('gerar-mo/index.html', paginaMO());
gravar('quem-somos/index.html', paginaSobre());
gravar('imoveis/index.html', paginaImoveis());
gravar('casas-prontas/index.html', paginaCasas());
gravar('404.html', naoEncontrada);
gravar('robots.txt', `User-agent: *\nAllow: /\nDisallow: /cadastro-ilha/\nDisallow: /gerar-mo/\nDisallow: /assets/mo/\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
gravar('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...EMP.map((e) => `/${e.slug}/`), COND4, PP, '/quem-somos/', '/imoveis/', '/privacidade/'].map((p) => `  <url><loc>${SITE.url}${p}</loc><lastmod>${SITE.atualizado}</lastmod></url>`).join('\n')}
</urlset>
`);
// Cabeçalhos de cache para hospedagens que leem _headers (Cloudflare Pages, Netlify).
gravar('_headers', `/assets/*\n  Cache-Control: public, max-age=2592000\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
// Hostinger (Apache/LiteSpeed): cache, compressão e HTTPS.
gravar('.htaccess', `RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]
RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]
ErrorDocument 404 /404.html
<IfModule mod_expires.c>
ExpiresActive On
ExpiresByType image/webp "access plus 30 days"
ExpiresByType image/png "access plus 30 days"
ExpiresByType image/jpeg "access plus 30 days"
ExpiresByType font/woff2 "access plus 1 year"
ExpiresByType text/css "access plus 7 days"
ExpiresByType text/javascript "access plus 7 days"
ExpiresByType application/javascript "access plus 7 days"
</IfModule>
<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript image/svg+xml application/xml
</IfModule>
`);

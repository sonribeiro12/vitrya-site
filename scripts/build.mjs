import { readFileSync } from 'node:fs';
// Gera as páginas estáticas em public/. Sem dependências: `node scripts/build.mjs`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
];

const PERGUNTAS = [
  ['A simulação vale como aprovação de crédito?', 'Não. O resultado é uma estimativa comercial. A aprovação, os subsídios e os valores finais dependem da análise de crédito da Caixa e das condições vigentes de cada construtora.'],
  ['Quais dados eu preciso para simular?', 'Nome do cliente, idade ou data de nascimento e renda bruta familiar. No Parque Primavera e no São Miguel, também se é o primeiro imóvel. Não pedimos CPF nem documentos para simular.'],
  ['O site guarda os dados do meu cliente?', 'Não. O cálculo acontece no seu celular ou computador. Nada do que você digita no simulador é enviado ou armazenado pela Vitrya.'],
  ['Como envio a simulação para o cliente?', 'Toque em "Enviar no WhatsApp", escolha o contato e envie. Se preferir, copie o texto e cole onde quiser.'],
  ['Sou de outra imobiliária. Posso usar o simulador?', 'Pode. O simulador é aberto para corretores e imobiliárias. O site não pede nem guarda nome, telefone ou qualquer dado do seu cliente: o atendimento continua sendo seu.'],
];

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
<link rel="icon" href="/favicon.png" type="image/png" sizes="48x48">
<link rel="icon" href="/assets/img/icone-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body>
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="topo">
  <div class="faixa">
    <a href="/" aria-label="${SITE.nome}, página inicial"><img src="/assets/img/vitrya-oficial.png" alt="${SITE.nome}" width="640" height="213"></a>
    <nav aria-label="Principal">
      <a class="so-largo" href="/#empreendimentos">Empreendimentos</a>
      <a class="so-largo" href="/#como-funciona">Como funciona</a>
      <a class="so-largo" href="${PORTAL}" target="_blank" rel="noopener">Imóveis</a>
      <a class="so-largo" href="/#noticias">Notícias</a>
      <a class="so-largo" href="/#parcerias">Parcerias</a>
      <a class="botao primario pequeno" href="/#empreendimentos">Simular</a>
    </nav>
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
        <ul>${EMP.map((e) => `<li><a href="/${e.slug}/">${e.nome}</a></li>`).join('')}<li><a href="${PORTAL}" target="_blank" rel="noopener">Imóveis para venda e aluguel</a></li></ul>
      </div>
      <div>
        <h3>Contato</h3>
        <ul>
          <li><a href="${zap('Olá, Anderson! Vim pelo site da Vitrya.')}" rel="noopener">WhatsApp ${SITE.whatsappExibido}</a></li>
          <li><a href="${SITE.instagram}" rel="noopener">Instagram @ribeiroimoveislrv</a></li>
          <li>${SITE.cidade}, ${SITE.uf}</li>
          <li><a href="/privacidade/">Privacidade</a></li>
        </ul>
      </div>
    </div>
    <p class="fino">As simulações deste site são estimativas comerciais e não representam aprovação de crédito. Valores, subsídios e prazos dependem da análise da Caixa e das condições vigentes de cada construtora. Imagens artísticas ilustrativas.${SITE.creci ? ` ${esc(SITE.creci)}.` : ''}</p>
  </div>
</footer>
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
    <details class="extras" data-campo="extras" hidden>
      <summary>Tem FGTS, valor à vista ou outro sinal?</summary>
      <div class="campos">
        <div class="campo"><label for="sim-fgts">FGTS (R$)</label><input type="text" id="sim-fgts" inputmode="decimal" autocomplete="off"></div>
        <div class="campo"><label for="sim-avista">À vista (R$)</label><input type="text" id="sim-avista" inputmode="decimal" autocomplete="off"></div>
        <div class="campo largo"><label for="sim-sinal">Sinal desejado (R$)</label><input type="text" id="sim-sinal" inputmode="decimal" autocomplete="off"><span class="dica">Em branco, usa o sinal padrão do empreendimento.</span></div>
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
const LOGO = { aguas: 'aguas-logo', primavera: 'primavera-logo', saomiguel: 'saomiguel-logo' };
const CAPA = { aguas: 'b-aguas', primavera: 'b-primavera', saomiguel: 'b-saomiguel' };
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

function cartoes() {
  return EMP.map((e) => `<article class="cartao">
      <a class="foto" href="/${e.slug}/#simulador" target="_blank" rel="noopener" aria-label="Simular ${e.nome} (abre em outra aba)">
        <img src="/assets/img/${e.img}.webp" alt="Imagem artística do ${e.nome}, em ${e.local}" width="960" height="540" loading="lazy">
        <span class="local">${e.local}</span>
        <span class="etiqueta">${e.cartao[0]}</span>
      </a>
      <div class="corpo">
        <h3>${e.nome}</h3>
        <p>${e.chamada}</p>
        <p class="renda">${e.cartao[1]}</p>
        <div class="links">
          <a class="botao primario" href="/${e.slug}/#simulador" target="_blank" rel="noopener">Simular ${e.nome.replace(' Residence', '')} <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </article>`).join('\n    ');
}

function imoveis() {
  return `<section class="portal" id="imoveis">
  <div class="faixa">
    <div>
      <span class="sobre">Venda e aluguel</span>
      <h2>Conheça nossos imóveis</h2>
      <p>Imóveis para comprar ou alugar em ${SITE.cidade}, no site oficial da ${SITE.nome}.</p>
    </div>
    <a class="botao claro" href="${PORTAL}" target="_blank" rel="noopener">Ver imóveis em vitryaimoveis.com.br <span aria-hidden="true">↗</span></a>
  </div>
</section>`;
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

const QUADROS = [
  { aba: 'Águas do Cerrado', ilha: true, link: '/aguas-do-cerrado/#simulador' },
  { aba: 'Parque Primavera', trilho: 'Lucas do Rio Verde', nome: 'Parque Primavera', grito: 'Condomínio-clube', apoio: 'Apartamentos de 2 quartos com piscinas e espaço gourmet.', link: '/parque-primavera/#simulador', acao: 'Simular Parque Primavera', img: 'b-primavera' },
  { aba: 'São Miguel', trilho: 'Lucas do Rio Verde', nome: 'São Miguel Residence', grito: 'Suíte e sacada', apoio: 'Arquitetura contemporânea, paisagismo e lazer.', link: '/sao-miguel/#simulador', acao: 'Simular São Miguel', img: 'b-saomiguel' },
];

function quadroIlha() {
  return `<picture><source media="(min-width: 720px)" srcset="/assets/img/b-aguas.webp"><img class="fundo" src="/assets/img/b-aguas-m.webp" alt="Imagem artística do Residencial Águas do Cerrado" width="900" height="506" fetchpriority="high"></picture>
      <img class="pessoa" src="/assets/img/anderson.webp" alt="${SITE.responsavel}, ${SITE.nome}" width="760" height="826">
      <div class="veu"></div>
      <div class="faixa letreiro">
        <span class="trilho">Lucas do Rio Verde</span>
        <p class="nome">Águas do Cerrado</p>
        <p class="grito">448 unidades <span>liberadas</span> para 2027</p>
        <p class="apoio">Seu novo endereço começa com <strong>planejamento.</strong></p>
        <a class="botao primario" href="/aguas-do-cerrado/#simulador" target="_blank" rel="noopener">Conhecer e simular <span aria-hidden="true">→</span></a>
        <div class="selos">
          <img src="/assets/img/vitrya-oficial.png" alt="Vitrya Imóveis" height="30" loading="lazy">
          <img src="/assets/img/aguas-logo.png" alt="Residencial Águas do Cerrado" height="44" loading="lazy">
          <img src="/assets/img/ilha-oficial.png" alt="Construtora Ilha" height="30" loading="lazy">
        </div>
        <p class="ressalva">Consulte disponibilidade e condições. Imagem ilustrativa.</p>
      </div>`;
}

function vitrine() {
  const quadros = QUADROS.map((q, i) => `<article class="quadro${i === 0 ? ' ativo' : ''}${q.ilha ? ' ilha' : ''}" data-quadro id="quadro-${i}" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${QUADROS.length}: ${q.aba}">
      ${q.ilha ? quadroIlha() : `<picture><source media="(min-width: 720px)" srcset="/assets/img/${q.img}.webp"><img class="fundo" src="/assets/img/${q.img}-m.webp" alt="Imagem artística do ${q.nome}" width="900" height="506" loading="lazy"></picture>
      <div class="veu"></div>
      <div class="faixa letreiro">
        <span class="trilho">${q.trilho}</span>
        <p class="nome">${q.nome}</p>
        <p class="grito">${q.grito}</p>
        <p class="apoio">${q.apoio}</p>
        <a class="botao primario" href="${q.link}" target="_blank" rel="noopener">${q.acao} <span aria-hidden="true">→</span></a>
      </div>`}
    </article>`).join('\n    ');
  return `<section class="vitrine" data-vitrine aria-roledescription="carrossel" aria-label="Destaques">
  <div class="palco">
    ${quadros}
  </div>
  <div class="controles">
    <div class="faixa">
      <button class="seta" type="button" data-anterior aria-label="Destaque anterior">‹</button>
      <div class="abas" role="tablist" aria-label="Escolher destaque">
        ${QUADROS.map((q, i) => `<button type="button" role="tab" data-aba aria-controls="quadro-${i}" aria-selected="${i === 0}">${q.aba}</button>`).join('\n        ')}
      </div>
      <button class="seta" type="button" data-proximo aria-label="Próximo destaque">›</button>
    </div>
  </div>
</section>`;
}

const inicio = `${cabeca({
  titulo: 'Vitrya Imóveis | Simulador Minha Casa Minha Vida em Lucas do Rio Verde',
  descricao: 'Simule o Minha Casa Minha Vida em Lucas do Rio Verde: Águas do Cerrado, Parque Primavera e São Miguel. Resultado pronto para o WhatsApp. Aberto para corretores e imobiliárias.',
  caminho: '/', jsonld: [negocio, faq],
})}
${vitrine()}
<section class="secao branca" id="empreendimentos">
  <div class="faixa">
    <div class="cabecalho">
      <span class="sobre">Simulador Minha Casa Minha Vida</span>
      <h1 class="como-h2">Escolha o empreendimento para simular</h1>
      <p>O simulador abre em outra aba, já com as regras do empreendimento. O resultado sai em texto pronto para enviar no WhatsApp.</p>
    </div>
    <div class="grade tres">
    ${cartoes()}
    </div>
  </div>
</section>
<div class="numeros-faixa">
  <div class="faixa">
    <p><strong>448</strong><span>unidades liberadas para 2027 no Águas do Cerrado</span></p>
    <p><strong>3</strong><span>empreendimentos em ${SITE.cidade}</span></p>
    <p><strong>1 min</strong><span>para ter a estimativa pronta</span></p>
    <p><strong>0</strong><span>cadastro, CPF ou dado guardado</span></p>
  </div>
</div>
<section class="passos" id="como-funciona">
  <div class="faixa">
    <div class="cabecalho"><span class="sobre">Como funciona</span><h2>Da renda do cliente à mensagem pronta</h2></div>
    <ol>
      <li><strong>Escolha o empreendimento</strong><span>Pela renda: abaixo de R$ 5.000, Águas do Cerrado. Acima, Parque Primavera ou São Miguel.</span></li>
      <li><strong>Informe nome, idade e renda</strong><span>Sem CPF e sem documentos. FGTS e valor à vista entram como opcionais.</span></li>
      <li><strong>Envie no WhatsApp</strong><span>O texto sai formatado, com entrada, sinal, parcelas e a primeira prestação estimada.</span></li>
    </ol>
  </div>
</section>
${imoveis()}
${noticias()}
<section class="secao" id="duvidas">
  <div class="faixa">
    <div class="cabecalho"><span class="sobre">Dúvidas</span><h2>Sobre o simulador</h2></div>
    <div class="perguntas">
      ${PERGUNTAS.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n      ')}
    </div>
  </div>
</section>
${parceiro()}
${rodape()}`;

function paginaEmp(e) {
  const titulo = `${e.nome} em ${e.local}: simulação Minha Casa Minha Vida | Vitrya`;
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
    <p>${e.chamada}</p>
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
${parceiro()}
${proposta(e)}
${rodape()}`;
}

const privacidade = `${cabeca({
  titulo: 'Privacidade | Vitrya Imóveis',
  descricao: 'Como o site da Vitrya Imóveis trata os dados: o simulador calcula no seu aparelho e não envia nem armazena dados de clientes.',
  caminho: '/privacidade/',
})}
<div class="faixa prosa">
  <h1>Privacidade</h1>
  <p>Este site foi feito para corretores simularem e compartilharem condições de compra. Ele não tem cadastro, não usa cookies de publicidade e não tem pixel de rastreamento.</p>
  <h2>Simulador</h2>
  <p>O cálculo acontece no seu navegador. Nome, idade, renda e demais dados digitados não são enviados nem armazenados pela Vitrya.</p>
  <h2>WhatsApp</h2>
  <p>Ao tocar em um botão de WhatsApp, o texto é aberto no seu aplicativo e só é enviado se você confirmar. A partir daí valem as regras do WhatsApp.</p>
  <h2>Contato</h2>
  <p>Dúvidas sobre privacidade: fale com o ${SITE.responsavel} pelo WhatsApp ${SITE.whatsappExibido}.</p>
  <p class="nota">Atualizado em 13/12/2026.</p>
</div>
${rodape()}`;

const naoEncontrada = `${cabeca({ titulo: 'Página não encontrada | Vitrya Imóveis', descricao: 'Página não encontrada.', caminho: '/404.html' })}
<div class="faixa prosa">
  <h1>Página não encontrada</h1>
  <p>O endereço pode ter mudado. Volte ao início para simular.</p>
  <p><a class="botao primario" href="/">Ir para o início</a></p>
</div>
${rodape()}`.replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"');

// ── Escrita ───────────────────────────────────────────────────────────────
function gravar(caminho, conteudo) {
  const destino = join(PUBLIC, caminho);
  mkdirSync(dirname(destino), { recursive: true });
  if (BASE && caminho.endsWith('.html')) conteudo = conteudo.replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}/`);
  writeFileSync(destino, conteudo);
  console.log('ok', caminho, `${(Buffer.byteLength(conteudo) / 1024).toFixed(1)} kB`);
}

gravar('index.html', inicio);
for (const e of EMP) gravar(`${e.slug}/index.html`, paginaEmp(e));
gravar('privacidade/index.html', privacidade);
gravar('404.html', naoEncontrada);
gravar('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
gravar('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...EMP.map((e) => `/${e.slug}/`), '/privacidade/'].map((p) => `  <url><loc>${SITE.url}${p}</loc><lastmod>${SITE.atualizado}</lastmod></url>`).join('\n')}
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

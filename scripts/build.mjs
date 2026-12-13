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
    id: 'santoangelo', slug: 'santo-angelo', nome: 'Residencial Santo Ângelo', local: 'Sorriso',
    chamada: 'Casas de 2 dormitórios com quintal, em Sorriso.',
    resumo: 'Casas individuais da Pacaembu com quintal, em um bairro com áreas de lazer e convivência.',
    fatos: [['Tipo', 'Casa de 2 dormitórios com quintal'], ['Valor de referência', 'R$ 225.000,00'], ['Renda familiar', 'De R$ 2.000 a R$ 13.000'], ['Programa', 'Minha Casa Minha Vida, Faixas 1 a 3 e Classe Média'], ['Entrada', 'Sinal e saldo em 24 parcelas, ou plano estendido de até 60'], ['Construtora', 'Pacaembu']],
    pontos: ['Subsídio estadual MT PAR conforme a faixa', '24 primeiras parcelas da entrada sem juros e sem correção', 'Financiamento Caixa pelo sistema PRICE/TR'],
    cartao: ['Valor de referência R$ 225 mil', 'Renda familiar de R$ 2.000 a R$ 13.000'],
    img: 'santo-angelo', img2: 'santo-angelo-2',
  },
];

const PERGUNTAS = [
  ['A simulação vale como aprovação de crédito?', 'Não. O resultado é uma estimativa comercial. A aprovação, os subsídios e os valores finais dependem da análise de crédito da Caixa e das condições vigentes de cada construtora.'],
  ['Quais dados eu preciso para simular?', 'Nome do cliente, idade ou data de nascimento e renda bruta familiar. No Parque Primavera e no São Miguel, também se é o primeiro imóvel. Não pedimos CPF nem documentos para simular.'],
  ['O site guarda os dados do meu cliente?', 'Não. O cálculo acontece no seu celular ou computador. Nada do que você digita no simulador é enviado ou armazenado pela Vitrya.'],
  ['Como envio a simulação para o cliente?', 'Toque em "Enviar no WhatsApp", escolha o contato e envie. Se preferir, copie o texto e cole onde quiser.'],
  ['Atendo em outra cidade. Posso ser parceiro?', `Sim. A Vitrya atende ${SITE.cidade} e Sorriso. Chame o ${SITE.responsavel} no WhatsApp para combinar a parceria.`],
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
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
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
      <a class="so-largo" href="/#simulador">Simulador</a>
      <a class="so-largo" href="/#empreendimentos">Empreendimentos</a>
      <a class="botao azul pequeno" href="/#parceiro">Seja parceiro</a>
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
        <p style="margin-top:10px">Imóveis e Minha Casa Minha Vida em ${SITE.cidade} e Sorriso, ${SITE.uf}.</p>
      </div>
      <div>
        <h3>Empreendimentos</h3>
        <ul>${EMP.map((e) => `<li><a href="/${e.slug}/">${e.nome}</a></li>`).join('')}</ul>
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
  return `<form class="sim" id="simulador" data-simulador data-inicial="${inicial}" novalidate>
  <${nivel}>Simulador Minha Casa Minha Vida</${nivel}>
  <fieldset class="escolha">
    <legend>Empreendimento</legend>
    ${EMP.map((e) => `<label><input type="radio" name="emp" value="${e.id}"${e.id === inicial ? ' checked' : ''}><span>${e.nome.replace('Residencial ', '').replace(' Residence', '')}<small>${e.local}</small></span></label>`).join('\n    ')}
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
    </div>
    <p class="nota">Estimativa comercial, sujeita à análise de crédito da Caixa. O cálculo é feito no seu aparelho: nenhum dado do cliente é enviado ao site.</p>
  </div>
</form>`;
}

function cartoes() {
  return EMP.map((e, i) => `<article class="cartao">
      <img src="/assets/img/${e.img}.webp" alt="Imagem artística do ${e.nome}, em ${e.local}" width="960" height="540"${i > 0 ? ' loading="lazy"' : ''}>
      <div class="corpo">
        <span class="local">${e.local}</span>
        <h3>${e.nome}</h3>
        <p>${e.chamada}</p>
        <ul class="fatos">${e.cartao.map((f) => `<li>${f}</li>`).join('')}</ul>
        <div class="links">
          <a class="botao primario pequeno" href="/?e=${e.id}#simulador">Simular</a>
          <a class="botao contorno pequeno" href="/${e.slug}/">Ver detalhes</a>
        </div>
      </div>
    </article>`).join('\n    ');
}

function parceiro() {
  return `<section class="parceiro" id="parceiro">
  <div class="faixa">
    <div class="texto">
      <img class="marca" src="/assets/img/vitrya-branco.png" alt="${SITE.nome}" width="640" height="229" loading="lazy">
      <span class="sobre">Para corretores</span>
      <h2>Seja corretor parceiro Vitrya</h2>
      <p>Você traz o cliente. A Vitrya entra com os empreendimentos, a simulação e o apoio até o contrato.</p>
      <ul class="vantagens">
        <li><strong>Quatro empreendimentos para oferecer</strong><span>Do primeiro apartamento pelo Minha Casa Minha Vida à suíte com sacada, em ${SITE.cidade} e Sorriso.</span></li>
        <li><strong>Simulação pronta em um minuto</strong><span>Sem planilha e sem cadastro. O texto sai formatado para o WhatsApp do seu cliente.</span></li>
        <li><strong>Apoio na análise de crédito</strong><span>A equipe orienta a documentação e acompanha a análise na Caixa com você.</span></li>
        <li><strong>Atendimento direto com o gestor</strong><span>Você fala com o ${SITE.responsavel} pelo WhatsApp, sem fila.</span></li>
      </ul>
    </div>
    <form class="convite" data-convite data-fone="${SITE.whatsapp}">
      <h3>Fale com o ${SITE.responsavel}</h3>
      <p>Preencha se quiser e toque no botão. A conversa abre no seu WhatsApp.</p>
      <div class="campo"><label for="par-nome">Seu nome</label><input type="text" id="par-nome" autocomplete="name" maxlength="60"></div>
      <div class="campo"><label for="par-cidade">Cidade onde atende</label><input type="text" id="par-cidade" autocomplete="address-level2" maxlength="60"></div>
      <div class="campo"><label for="par-creci">CRECI (opcional)</label><input type="text" id="par-creci" autocomplete="off" maxlength="20"></div>
      <button class="botao whats" type="submit">Quero ser parceiro</button>
      <p class="telefone">WhatsApp <a href="${zap('Olá, Anderson! Quero ser corretor parceiro da Vitrya.')}" rel="noopener">${SITE.whatsappExibido}</a></p>
    </form>
  </div>
</section>`;
}

// ── Páginas ───────────────────────────────────────────────────────────────
const negocio = {
  '@context': 'https://schema.org', '@type': 'RealEstateAgent', '@id': SITE.url + '/#vitrya',
  name: SITE.nome, url: SITE.url + '/', image: SITE.url + '/assets/img/og.jpg', logo: SITE.url + '/assets/img/vitrya-oficial.png',
  telephone: '+' + SITE.whatsapp, sameAs: [SITE.instagram],
  address: { '@type': 'PostalAddress', addressLocality: SITE.cidade, addressRegion: SITE.uf, addressCountry: 'BR' },
  areaServed: [{ '@type': 'City', name: 'Lucas do Rio Verde' }, { '@type': 'City', name: 'Sorriso' }],
  description: 'Imobiliária em Lucas do Rio Verde com simulador Minha Casa Minha Vida e programa de corretores parceiros.',
};
const faq = {
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: PERGUNTAS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
};

const inicio = `${cabeca({
  titulo: 'Vitrya Imóveis | Simulador Minha Casa Minha Vida em Lucas do Rio Verde',
  descricao: 'Simule o Minha Casa Minha Vida em Lucas do Rio Verde e Sorriso: Águas do Cerrado, Parque Primavera, São Miguel e Santo Ângelo. Resultado pronto para o WhatsApp. Seja corretor parceiro Vitrya.',
  caminho: '/', jsonld: [negocio, faq],
})}
<section class="abertura">
  <div class="faixa">
    <div class="texto">
      <span class="sobre">Corretores parceiros · ${SITE.cidade} e Sorriso</span>
      <h1>Simule o Minha Casa Minha Vida do seu cliente e envie no WhatsApp.</h1>
      <p class="linha-fina">Escolha o empreendimento, informe a renda e receba a estimativa de entrada, sinal e parcelas em texto pronto para compartilhar.</p>
    </div>
    <div class="texto apoio">
      <ul class="provas">
        <li>Quatro empreendimentos em ${SITE.cidade} e Sorriso</li>
        <li>Sem cadastro e sem CPF do cliente</li>
        <li>Subsídios e parcelas da entrada já calculados</li>
      </ul>
      <p><a class="botao contorno" href="#parceiro">Quero ser corretor parceiro</a></p>
    </div>
    ${simulador('aguas')}
  </div>
</section>
<section class="secao branca" id="empreendimentos">
  <div class="faixa">
    <div class="cabecalho">
      <h2>Empreendimentos para oferecer ao seu cliente</h2>
      <p>Cada um tem regras próprias de entrada e financiamento. O simulador já aplica as de cada empreendimento.</p>
    </div>
    <div class="grade">
    ${cartoes()}
    </div>
  </div>
</section>
${parceiro()}
<section class="secao" id="duvidas">
  <div class="faixa">
    <div class="cabecalho"><h2>Dúvidas sobre o simulador</h2></div>
    <div class="perguntas">
      ${PERGUNTAS.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n      ')}
    </div>
  </div>
</section>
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
  <p><a class="botao primario" href="/">Ir para o simulador</a></p>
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
// Ícone da aba: iniciais em azul e laranja. Não é o logo (o logo oficial nunca é redesenhado).
gravar('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b428a"/><path d="M18 20l14 26 14-26" fill="none" stroke="#f45d1c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`);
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

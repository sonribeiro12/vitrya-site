// Busca manchetes públicas sobre habitação e mercado imobiliário em Mato Grosso
// (Google Notícias, RSS) e grava data/noticias.json. Guarda só título, fonte,
// data e link: o texto da matéria fica no site de origem.
// Se a busca falhar ou vier vazia, o arquivo anterior é mantido.
import { writeFileSync, existsSync, readFileSync } from 'node:fs';

const BUSCAS = [
  '"Lucas do Rio Verde" imóveis OR habitação OR loteamento OR moradia',
  'Sorriso MT imóveis OR habitação OR "casa própria"',
  'mercado imobiliário "Mato Grosso"',
  '"Minha Casa Minha Vida" "Mato Grosso"',
  '"SER Família Habitação"',
];
const LOCAL = /\b(MT|Mato Grosso|mato-grossens\w*|Cuiabá|Várzea Grande|Lucas do Rio Verde|Sorriso|Sinop|Nova Mutum|Rondonópolis|Tangará|Primavera do Leste|Campo Novo do Parecis|Barra do Garças)\b/i;
const TEMA = /imóve|imobili|habita|moradia|casa própria|casas\b|apartamento|loteamento|minha casa|financiamento|aluguel|ser família|construção civil|residencial/i;
const FORA = /Mato Grosso do Sul|\bMS\b|violência|polícia|preso|morte|morre|assassin|acidente|incêndio|golpe|fraude|invas/i;
const QUANTAS = 6, DIAS = 21, DESTINO = 'data/noticias.json';

const texto = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const campo = (item, tag) => { const m = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return m ? texto(m[1]) : ''; };
const palavras = (t) => new Set(t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((p) => p.length > 3));
const parecida = (a, b) => { const A = palavras(a), B = palavras(b); let c = 0; for (const p of A) if (B.has(p)) c++; return c / Math.min(A.size, B.size) > 0.5; };

const achadas = [];
for (const q of BUSCAS) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:' + DIAS + 'd')}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    for (const item of (await r.text()).split('<item>').slice(1)) {
      const fonte = campo(item, 'source');
      let titulo = campo(item, 'title');
      if (fonte && titulo.endsWith(' - ' + fonte)) titulo = titulo.slice(0, -fonte.length - 3);
      const link = campo(item, 'link'), data = new Date(campo(item, 'pubDate'));
      if (!titulo || !/^https:\/\//.test(link) || isNaN(data)) continue;
      if (!LOCAL.test(titulo) || !TEMA.test(titulo) || FORA.test(titulo)) continue;
      if (Date.now() - data > DIAS * 864e5) continue;
      achadas.push({ titulo, fonte: fonte.replace(/^www\./, ''), link, data: data.toISOString().slice(0, 10) });
    }
  } catch (e) { console.error('falhou:', q, e.message); }
}
achadas.sort((a, b) => b.data.localeCompare(a.data));
const lista = [];
for (const n of achadas) if (!lista.some((m) => parecida(m.titulo, n.titulo)) && lista.filter((m) => m.fonte === n.fonte).length < 2) lista.push(n);
const final = lista.slice(0, QUANTAS);

if (final.length < 3) {
  console.error(`só ${final.length} manchetes: mantive o arquivo anterior`);
  process.exit(existsSync(DESTINO) ? 0 : 1);
}
const antes = existsSync(DESTINO) ? JSON.parse(readFileSync(DESTINO, 'utf8')).itens : [];
const mudou = JSON.stringify(antes) !== JSON.stringify(final);
if (mudou) writeFileSync(DESTINO, JSON.stringify({ atualizado: new Date().toISOString().slice(0, 10), itens: final }, null, 2) + '\n');
console.log(mudou ? 'atualizado' : 'sem mudança', final.length);
for (const n of final) console.log(' ', n.data, '|', n.fonte, '|', n.titulo);

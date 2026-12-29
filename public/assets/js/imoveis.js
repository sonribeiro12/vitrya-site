// Vitrine de imóveis: lê a vitrine pública do CRM e mostra aqui, sem sair do site.
const API = 'https://app.ribeiroimoveis.net/api/public/v1/properties';
const raiz = document.querySelector('[data-vitrine]');
const ZAP = raiz.dataset.zap;
const lista = document.querySelector('[data-lista]');
const aviso = document.querySelector('[data-aviso]');
const mais = document.querySelector('[data-mais]');
const form = raiz.querySelector('form');
const ficha = document.querySelector('[data-ficha]');
const TIPOS = { house: 'Casa', apartment: 'Apartamento', land: 'Terreno', commercial: 'Comercial', rural: 'Rural', other: 'Imóvel' };
const real = (centavos) => (Number(centavos) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const el = (tag, classe, texto) => { const n = document.createElement(tag); if (classe) n.className = classe; if (texto != null) n.textContent = texto; return n; };
const foto = (slug, id) => `${API}/${encodeURIComponent(slug)}/photos/${id}`;
const area = (v) => { const n = Number(v); return n >= 10000 ? `${(n / 10000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ha` : `${n.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} m²`; };

function preco(p) {
  const partes = [];
  if (p.sale_cents) partes.push(real(p.sale_cents));
  if (p.rent_cents) partes.push(`${real(p.rent_cents)}/mês`);
  return partes.join(' · ') || 'Consulte';
}
function medidas(p) {
  return [p.bedrooms ? `${p.bedrooms} quarto${p.bedrooms > 1 ? 's' : ''}` : '', p.bathrooms ? `${p.bathrooms} banheiro${p.bathrooms > 1 ? 's' : ''}` : '',
    p.parking ? `${p.parking} vaga${p.parking > 1 ? 's' : ''}` : '', p.area_m2 ? area(p.area_m2) : ''].filter(Boolean).join(' · ');
}
function cartao(p) {
  const a = el('a', 'im-cartao');
  a.href = `?imovel=${encodeURIComponent(p.slug)}`;
  a.addEventListener('click', (e) => { e.preventDefault(); abrir(p.slug, true); });
  const img = el('img'); img.loading = 'lazy'; img.alt = ''; img.width = 720; img.height = 540; img.src = foto(p.slug, p.cover_id);
  const corpo = el('div', 'im-corpo');
  corpo.append(el('span', 'im-selo', `${p.purpose === 'rent' ? 'Aluguel' : 'Venda'} · ${TIPOS[p.kind] || 'Imóvel'}`), el('strong', '', p.title),
    el('small', '', [p.neighborhood, p.city].filter(Boolean).join(', ')), el('span', 'im-medidas', medidas(p)), el('span', 'im-preco', preco(p)), el('span', 'im-cod', p.code));
  a.append(img, corpo);
  return a;
}

let pagina = 1;
async function carregar(reinicia) {
  if (reinicia) { pagina = 1; lista.replaceChildren(); }
  const dados = new FormData(form);
  const q = new URLSearchParams({ page: String(pagina) });
  for (const chave of ['purpose', 'kind', 'bedrooms', 'location']) { const v = String(dados.get(chave) || '').trim(); if (v) q.set(chave, v); }
  aviso.textContent = 'Carregando imóveis…'; mais.hidden = true;
  try {
    const r = await fetch(`${API}?${q}`);
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json();
    lista.append(...d.items.map(cartao));
    aviso.textContent = lista.children.length ? '' : 'Nenhum imóvel com esses filtros. Tente tirar um deles.';
    mais.hidden = !d.next;
  } catch { aviso.textContent = 'Não foi possível carregar os imóveis agora. Tente de novo em instantes.'; }
}
form.addEventListener('submit', (e) => { e.preventDefault(); carregar(true); });
form.addEventListener('change', () => carregar(true));
mais.addEventListener('click', () => { pagina += 1; carregar(false); });

async function abrir(slug, empilha) {
  const corpo = ficha.querySelector('[data-ficha-corpo]');
  corpo.replaceChildren(el('p', 'im-aviso', 'Abrindo o imóvel…'));
  ficha.hidden = false; document.body.classList.add('im-aberta');
  if (empilha) history.pushState({ imovel: slug }, '', `?imovel=${encodeURIComponent(slug)}`);
  try {
    const r = await fetch(`${API}/${encodeURIComponent(slug)}`);
    if (!r.ok) throw new Error(String(r.status));
    const p = (await r.json()).property;
    const grande = el('img', 'im-grande'); grande.alt = p.title; grande.src = foto(p.slug, p.photos[0]);
    const tira = el('div', 'im-tira');
    p.photos.forEach((id, i) => { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', `Foto ${i + 1}`); const m = el('img'); m.loading = 'lazy'; m.alt = ''; m.src = foto(p.slug, id); b.append(m); b.addEventListener('click', () => { grande.src = m.src; }); tira.append(b); });
    const extras = [p.suites ? `${p.suites} suíte${p.suites > 1 ? 's' : ''}` : '', p.built_area_m2 ? `${area(p.built_area_m2)} construídos` : '', p.land_area_m2 ? `terreno de ${area(p.land_area_m2)}` : '',
      p.condo_fee_cents ? `condomínio ${real(p.condo_fee_cents)}` : '', p.accepts_financing ? 'aceita financiamento' : '', p.accepts_trade ? 'aceita permuta' : ''].filter(Boolean).join(' · ');
    const zap = el('a', 'botao whats', 'Falar no WhatsApp sobre este imóvel'); zap.rel = 'noopener';
    zap.href = `https://wa.me/${ZAP}?text=${encodeURIComponent(`Olá! Vi no site da Vitrya o imóvel ${p.code} (${p.title}) e quero mais informações.`)}`;
    const texto = el('div', 'im-texto'); String(p.public_description || '').split(/\n+/).filter(Boolean).forEach((t) => texto.append(el('p', '', t)));
    corpo.replaceChildren(grande, tira, el('span', 'im-selo', `${p.purpose === 'rent' ? 'Aluguel' : 'Venda'} · ${TIPOS[p.kind] || 'Imóvel'} · ${p.code}`), el('h2', '', p.title),
      el('p', 'im-local', [p.neighborhood, p.city].filter(Boolean).join(', ')), el('p', 'im-preco', preco(p)), el('p', 'im-medidas', [medidas(p), extras].filter(Boolean).join(' · ')), zap, texto);
    document.title = `${p.title} | Vitrya Imóveis`;
  } catch { corpo.replaceChildren(el('p', 'im-aviso', 'Este imóvel não está mais disponível.')); }
}
function fechar(volta) {
  ficha.hidden = true; document.body.classList.remove('im-aberta'); document.title = 'Vitrya | Imóveis para comprar e alugar';
  if (volta) history.pushState({}, '', location.pathname);
}
ficha.querySelector('[data-fechar]').addEventListener('click', () => fechar(true));
ficha.addEventListener('click', (e) => { if (e.target === ficha) fechar(true); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ficha.hidden) fechar(true); });
addEventListener('popstate', () => { const s = new URLSearchParams(location.search).get('imovel'); if (s) abrir(s, false); else fechar(false); });

carregar(true);
const inicial = new URLSearchParams(location.search).get('imovel');
if (inicial) abrir(inicial, false);

// Menu principal: painel no celular e submenus (Empreendimentos, Ferramentas do corretor).
const nav = document.querySelector('[data-menu]');
const abrir = document.querySelector('[data-menu-abrir]');
if (nav && abrir) {
  const subs = [...nav.querySelectorAll('[data-sub]')];
  const fecharSubs = (exceto) => subs.forEach((b) => { if (b !== exceto) b.setAttribute('aria-expanded', 'false'); });
  const fecharTudo = () => { fecharSubs(); abrir.setAttribute('aria-expanded', 'false'); document.body.classList.remove('mn-aberto'); };
  abrir.addEventListener('click', () => {
    const vai = abrir.getAttribute('aria-expanded') !== 'true';
    abrir.setAttribute('aria-expanded', String(vai));
    document.body.classList.toggle('mn-aberto', vai);
    if (!vai) fecharSubs();
  });
  for (const b of subs) {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const vai = b.getAttribute('aria-expanded') !== 'true';
      fecharSubs(b);
      b.setAttribute('aria-expanded', String(vai));
    });
  }
  document.addEventListener('click', (e) => { if (!nav.contains(e.target) && e.target !== abrir) { fecharSubs(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const aberto = subs.find((b) => b.getAttribute('aria-expanded') === 'true'); fecharTudo(); (aberto || abrir).focus(); } });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) fecharTudo(); });
}

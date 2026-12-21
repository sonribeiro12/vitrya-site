// Cole no Espelho de Vendas do Dommus da ViaSul (página aberta e logada). Só lê a tela, não clica em unidade.
// Escolhe o empreendimento PARQUE PRIMAVERA no filtro, espera o espelho e devolve uma linha por bloco:
// bloco|unidades lidas|situação na ordem 401,402,403,404,301,...,104 (D disponível, R registrada, I indisponível,
// A assinada no banco, X distrato, V vendida, C conforme, ? desconhecida)
window.lerPP = async () => {
  const sel = document.querySelector('#sel-empreendimento-espelho'); if (!sel) return 'ERRO: abra o Espelho de Vendas antes';
  const o = [...sel.options].find((x) => /PARQUE PRIMAVERA/i.test(x.text)); if (!o) return 'ERRO: Parque Primavera não está na lista';
  if (sel.value !== o.value) { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); if (window.jQuery) jQuery(sel).trigger('change'); }
  for (let i = 0; i < 40 && document.querySelectorAll('.abrir-card-espelho').length < 448; i++) await new Promise((r) => setTimeout(r, 500));
  const L = { disponivel: 'D', registrado: 'R', indisponivel: 'I', 'assinado-banco': 'A', 'fase-distrato': 'X', vendido: 'V', conforme: 'C' }, res = {};
  document.querySelectorAll('.abrir-card-espelho').forEach((e) => {
    let p = e, bl = null; for (let i = 0; i < 10 && p; i++) { p = p.parentElement; const h = p && [...p.children].map((c) => c.textContent.match(/Bloco\s+BL(\d+)/)).find(Boolean); if (h) { bl = +h[1]; break; } }
    const st = [...e.classList].filter((c) => !/^(abrir-card-espelho|janela|h-100|tipologia-\d+)$/.test(c));
    (res[bl] = res[bl] || {})[e.textContent.trim()] = st.length === 1 ? (L[st[0]] || '?') : '?';
  });
  const ordem = [4, 3, 2, 1].flatMap((a) => [1, 2, 3, 4].map((f) => String(a * 100 + f)));
  return Object.keys(res).map(Number).sort((a, b) => a - b).map((b) => `${b}|${Object.keys(res[b]).length}|${ordem.map((u) => res[b][u] || '-').join('')}`).join('\n');
};
await lerPP();

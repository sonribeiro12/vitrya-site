// Cole no mapa de disponibilidade da Ilha (página aberta e logada). Só lê a tela, não clica em nada.
// Saída por bloco: bloco|unidades lidas|disponível,reservada,vendida do mapa|unidades que não estão verdes
window.lerCond4 = (de = 1, ate = 14) => [...document.querySelectorAll('h3')].filter((h) => /^ETAPA AZUL/.test(h.textContent.trim())).map((h) => {
  const g = h.closest('.disponibilidade-grupo'), n = +h.textContent.match(/Bloco\s+0?(\d+)/)[1], us = [...g.querySelectorAll('.disp-bloco')];
  const t = g.innerText.replace(/\s+/g, ' ').match(/DISPON[IÍ]VEL (\d+) RESERVADA (\d+) VENDIDA (\d+)/i);
  return [n, us.length, t ? t.slice(1, 4).join(',') : '?', us.filter((e) => !e.classList.contains('div-disponivel')).map((e) => e.innerText.replace(/\s+/g, ' ').trim().replace(/ [\d.,]+ m².*$/, '').replace(/\s/g, '')).join(',')];
}).filter(([n]) => n >= de && n <= ate).map((l) => l.join('|')).join('\n');
lerCond4();

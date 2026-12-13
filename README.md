# Site Vitrya Imóveis (vitryaimoveis.com)

Site estático para corretores parceiros: simulador MCMV por empreendimento, com texto pronto para WhatsApp, e a área "Seja corretor parceiro Vitrya".

- `public/` é o site pronto para hospedar (basta enviar esta pasta).
- `public/assets/js/sim.js` é o motor de cálculo. As regras vêm da skill `simulador-vitrya` (perfis de dez/2026). São referências comerciais: todo resultado é estimativa.
- `scripts/build.mjs` gera as páginas. Telefone, CRECI, textos e dados dos empreendimentos ficam no topo desse arquivo.

## Comandos

    node scripts/build.mjs        # gera as páginas em public/
    node --test tests/sim.test.mjs  # confere os cálculos
    node scripts/serve.mjs        # prévia em http://localhost:4173

Sem dependências: só Node 20 ou mais novo.

## Ao mudar uma regra

1. Altere as âncoras em `public/assets/js/sim.js`.
2. Ajuste o caso correspondente em `tests/sim.test.mjs` e rode os testes.
3. Rode o build e publique `public/`.

Campanhas temporárias não entram no simulador sem confirmação datada da construtora.

## Origem do conteúdo

Imagens e textos de apoio vieram do backup dos sites anteriores em `~/Vitrya-Automacao/projetos/sites-backup/2026-12-13/`. Os logos são os arquivos oficiais (Vitrya_Horizontal_Oficial e Vitrya_Horizontal_Branco), apenas redimensionados.

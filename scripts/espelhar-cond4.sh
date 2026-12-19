#!/bin/bash
# Espelha no site a disponibilidade do Condomínio 4. Uso: bash scripts/espelhar-cond4.sh leitura.txt
set -euo pipefail
export PATH="$HOME/.editor-video/node/bin:$PATH"
LEITURA=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
cd "$(dirname "$0")/.."
if [ -n "$(git status --porcelain)" ]; then echo "PAREI: há trabalho não salvo no site. Não publiquei para não levar mudança pela metade."; git status --short; exit 2; fi
[ "$(git branch --show-current)" = main ] || { echo "PAREI: o site não está na versão principal (main)."; exit 2; }
git pull -q --ff-only origin main
node scripts/situacao-cond4.mjs < "$LEITURA"
node scripts/build.mjs > /dev/null
node --test tests/*.test.mjs > /dev/null || { echo "PAREI: teste do site falhou."; git checkout -q -- .; exit 3; }
git add -A
git commit -q -m "Condomínio 4: disponibilidade conferida em $(date +%d/%m/%Y)"
git push -q origin main
DOMINIO=vitryaimoveis.com NODE="$(command -v node)" bash scripts/publicar.sh | tail -1
QUER=$(cat public/assets/cond4-situacao.json)
for _ in $(seq 1 16); do sleep 15; [ "$(curl -s "https://vitryaimoveis.com/assets/cond4-situacao.json?v=$RANDOM$RANDOM")" = "$QUER" ] && { echo "No ar e conferido."; exit 0; }; done
echo "Publicado, mas o site ainda não mostrou a versão nova. Conferir de novo em alguns minutos."; exit 4

#!/bin/bash
# Busca as manchetes e, só se mudaram, registra e republica o site no domínio.
set -e
cd "$(dirname "$0")/.."
NODE="${NODE:-$HOME/.editor-video/node/bin/node}"
"$NODE" scripts/noticias.mjs
if git diff --quiet -- data/noticias.json; then echo "Nada novo."; exit 0; fi
"$NODE" scripts/build.mjs >/dev/null
git add data/noticias.json public
git commit -qm "Notícias: atualização de $(date +%F)"
git push -q origin main
DOMINIO=vitryaimoveis.com NODE="$NODE" bash scripts/publicar.sh

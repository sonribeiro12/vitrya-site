#!/bin/bash
# Publica public/ no GitHub Pages (branch gh-pages).
#   bash scripts/publicar.sh                         -> https://sonribeiro12.github.io/vitrya-site/
#   DOMINIO=vitryaimoveis.com bash scripts/publicar.sh -> domínio próprio (depois do DNS apontado)
set -euo pipefail
cd "$(dirname "$0")/.."
REMOTO=$(git remote get-url origin)
NODE=${NODE:-node}
tmp=$(mktemp -d)
if [ -n "${DOMINIO:-}" ]; then BASE="" "$NODE" scripts/build.mjs >/dev/null; else BASE="/vitrya-site" "$NODE" scripts/build.mjs >/dev/null; fi
cp -R public/. "$tmp/"
BASE="" "$NODE" scripts/build.mjs >/dev/null   # devolve public/ ao estado do domínio próprio
touch "$tmp/.nojekyll"
[ -n "${DOMINIO:-}" ] && echo "$DOMINIO" > "$tmp/CNAME"
cd "$tmp"
git init -q -b gh-pages
git add -A
git -c user.name="Vitrya Site" -c user.email="noreply@vitryaimoveis.com" commit -q -m "Publicação $(date +%F\ %H:%M)"
git push -q -f "$REMOTO" gh-pages
echo "Publicado em gh-pages (${DOMINIO:-sonribeiro12.github.io/vitrya-site})"

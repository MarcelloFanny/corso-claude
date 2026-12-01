#!/bin/bash
# Configurazione di ArchimediaLAB su Mac (dati FTP di Aruba, utente del pannello): doppio clic su questo file.
cd "$(dirname "$0")" || exit 1
[ -x "./.node/bin/node" ] && export PATH="$PWD/.node/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo; echo "Node.js non è installato. Scaricalo da https://nodejs.org (versione LTS), installalo e riprova."; echo
  read -r -p "Premi Invio per chiudere"; exit 1
fi
[ -d node_modules ] || npm install --omit=dev || { read -r -p "Premi Invio per chiudere"; exit 1; }
npm run -s configura
echo; read -r -p "Premi Invio per chiudere questa finestra"

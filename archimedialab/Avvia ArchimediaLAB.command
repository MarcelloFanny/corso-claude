#!/bin/bash
# Avvio del pannello ArchimediaLAB su Mac: doppio clic su questo file.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo; echo "Node.js non è installato. Scaricalo da https://nodejs.org (versione LTS), installalo e riprova."; echo
  read -r -p "Premi Invio per chiudere"; exit 1
fi
if [ ! -d node_modules ]; then
  echo "Prima installazione dei componenti, attendi qualche minuto..."
  npm install --omit=dev || { read -r -p "Premi Invio per chiudere"; exit 1; }
fi
[ -f .env ] || npm run configura
PORTA=$(grep -E '^PORT=' .env 2>/dev/null | cut -d= -f2); PORTA=${PORTA:-3000}
( sleep 3; open "http://localhost:${PORTA}/admin" 2>/dev/null || xdg-open "http://localhost:${PORTA}/admin" 2>/dev/null ) &
echo; echo "Pannello avviato. Lascia aperta questa finestra mentre lavori; chiudila per spegnerlo."; echo
npm start

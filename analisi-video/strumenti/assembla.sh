#!/bin/sh
# assembla.sh DESTINAZIONE [privati] — mette insieme tutto quello che la pagina serve (tranne modello/, vedi prepara-modello.sh).
# «privati» usa i dati con licenze ristrette: solo per la pagina privata, mai per un sito pubblico.
set -e
Q=$(cd "$(dirname "$0")/.." && pwd); D=$1; mkdir -p "$D/corpo" "$D/omino"
for f in index.html app.js test.js programma.js oggi.js mobilita.js mobilita-pagina.js scheletro.js misuratore.js esercizi.js motore.js muscoli.js condizione.js helio.js corpo.js segui.js modelli.js riferimenti.js esempi.json; do cp "$Q/$f" "$D/"; done
if [ "$2" = privati ]; then cp "$Q/modelli-privati.js" "$D/modelli.js"; cp "$Q/riferimenti-privati.js" "$D/riferimenti.js"; cp "$Q/esempi-privati.json" "$D/esempi.json"; fi
for f in three.min.js atlante-dati.js rig.js disegno.js misure.js movimenti.js; do cp "$Q/../corpo-umano/$f" "$D/corpo/"; done
for f in prove.js catalogo.js corpo-mobile.js moto.js corpo.js muscoli-omino.js omino.js pose.js; do cp "$Q/../test-iniziale/$f" "$D/omino/"; done

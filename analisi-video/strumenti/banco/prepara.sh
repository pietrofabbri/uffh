#!/bin/sh
# Prepara il banco di prova in $BANCO (predefinito /tmp/banco): persone 3D con scheletro (esempi di three.js, solo per uso interno), three.js e lettore.
set -e; Q="$(cd "$(dirname "$0")" && pwd)"; B="${BANCO:-/tmp/banco}"; mkdir -p "$B/mp"; cp "$Q"/banco.html "$Q"/pose.py "$B"/; cd "$B"
for m in Xbot Soldier Michelle readyplayer.me; do [ -f $m.glb ] || curl -sfLO https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/$m.glb; done
[ -d three ] || { npm pack three@0.170.0 >/dev/null 2>&1; tar xzf three-0.170.0.tgz; mv package three; }
[ -f mp/pose.js ] || { npm pack @mediapipe/pose@0.5.1675469404 >/dev/null 2>&1; tar xzf mediapipe-pose-*.tgz; cp package/* mp/; rm -rf package; }
echo "pronto in $B: python3 immagini.py readyplayer.me 1   |   python3 sequenze.py readyplayer.me s|p"

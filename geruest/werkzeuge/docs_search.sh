#!/bin/bash
# docs_search im Container: Volltextsuche ueber die Offline-Doku unter /docs
# (Blender-5.2-Python-API, Three.js, Phaser). Aufruf: docs_search.sh "<begriff>"
set -u
cd /docs || { echo "keine Doku gemountet"; exit 1; }
rg --no-heading --max-count 3 --max-columns 300 -i -F -- "$1" . 2>/dev/null | head -60
n=$(rg -l -i -F -- "$1" . 2>/dev/null | wc -l)
echo "[${n} Dateien mit Treffern]"

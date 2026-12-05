#!/bin/bash
# blender_run im Container: fuehrt ein Python-Skript in Blender 5.2 headless aus.
# Im Lauf nur CPU-Vorschau (960x540, wenige Samples). Endbilder rendert das Harness nach dem Lauf.
# Aufruf: blender_run.sh <skript.py>
set -u
cd /projekt
export PI_VORSCHAU=1 PI_VORSCHAU_BREITE=960 PI_VORSCHAU_HOEHE=540
timeout 300 blender --background --factory-startup --python-exit-code 1 --python /werkzeuge/vorschau_hook.py --python "$1" 2>&1 | tail -c 12000
echo "[exit ${PIPESTATUS[0]}]"
ls -la /projekt/*.blend /projekt/render 2>/dev/null | head -40

# Lizenzen der mitgelieferten Bibliotheken (praxistest-v2)

Stand 03.12.2026. Nur fuer die Testlaeufe, lokal, kein Netzwerk im Container.

| Paket | Version | Lizenz | Quelle | SHA256 des Archivs |
|---|---|---|---|---|
| three.js (vendor/three/build, vendor/three/addons) | 0.187.0 | MIT (vendor/three/LICENSE) | https://registry.npmjs.org/three/-/three-0.187.0.tgz | FF540832DED0CFE919764D24A3D88F3E2A05F23303F876423E4F893841E90728 |
| Phaser (vendor/phaser) | 3.90.0 | MIT (vendor/phaser/LICENSE*) | https://registry.npmjs.org/phaser/-/phaser-3.90.0.tgz | C4E3A8DA498AB94AA8859C7A32CB89140D94BFD95D769BEE36A98CDEF1BEA6E6 |
| Soundeffekte (vendor/sfx: sprung, treffer, muenze, gewinn, verlust, klick als .ogg und .wav) | – | eigene Erzeugung mit ffmpeg-Synthese, keine fremden Aufnahmen, frei verwendbar | praxistests-v2\nacht\.., siehe PI-014-Protokoll | – |

Offline-Doku unter docs/ (nur zum Durchsuchen im Container, wird nicht weitergegeben):
- Blender 5.2 Python API, https://docs.blender.org/api/5.2/blender_python_reference_5_2.zip, als Text umgewandelt (Blender-Doku: CC-BY-SA 4.0)
- three.js Quelltext mit JSDoc (docs/three, MIT)
- Phaser-Typdefinitionen phaser.d.ts (MIT)

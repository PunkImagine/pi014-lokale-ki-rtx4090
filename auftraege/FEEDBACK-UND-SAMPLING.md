# Feedback-Vorlagen und Modelleinstellungen

## Werkzeugantwort (automatisch, nach jedem Aufruf)
```
[Budget] Schritt 23/80 · Zeit 31/90 min
[Ergebnis] <Ausgabe des Werkzeugs, gekürzt auf 4.000 Zeichen, Fehler immer vollständig>
[Bild] <Screenshot, falls das Modell Bilder lesen kann>
[Bildbericht] <für Modelle ohne Bildeingabe: Konsolenfehler, sichtbare Elemente mit Position/Größe, leere Flächen, Kontrastwarnungen>
[Prüfung] <Status je Muss-Kriterium: ✓ / ✗ mit Grund>
```

## Wenn das Modell festhängt (gleiche Fehlermeldung 3× in Folge)
```
Du hast denselben Fehler dreimal erhalten: <Fehler>.
Halte an. Schreib in 3 Sätzen, was die Ursache sein könnte. Prüfe sie mit docs_search oder einem minimalen Test, bevor du wieder Code änderst.
```

## Bei 80 % Budget
```
Noch <n> Schritte und <m> Minuten. Keine neuen Funktionen mehr. Behebe offene Muss-Kriterien und schreib ABGABE.md.
```

## Modelleinstellungen
Die Werte werden in Phase P1 aus den offiziellen Modellkarten übernommen und hier eingetragen. Pro Modell gilt die vom Hersteller empfohlene Einstellung für Denkmodus und Coding, nicht eine gemeinsame.

| Modell | Denkmodus | temperature | top_p | top_k | min_p | Kontext | Max. Ausgabe | Quelle |
|---|---|---|---|---|---|---|---|---|
| L1 Bonsai 2 27B PTQ1 | an | 1.0 | 0.95 | 20 | 0.05 | 64K | 16K | Modellkarte PrismML |
| L2 Qwen3.8 27B | an | 1.0 | 0.95 | 20 | 0.0 | 64K | 16K | Modellkarte Qwen |
| L3 Qwen3.8-Flash-Next | an | aus Karte | | | | 64K | 16K | Modellkarte Qwen |
| L5 Inkling 2 Mini | Standard | 1.0 | 1.0 | aus | 0.0 | 64K | 16K | generation_config.json |
| F1 Claude Code | Standard | – | – | – | – | – | – | – |

Vor dem Hauptlauf: pro Modell ein Kalibrierlauf mit der Pilotaufgabe, um Tool-Call-Format und Abbrüche auszuschließen. Dafür gibt es kein Ergebnis-Ranking.

# 1.24.0 – Chat-Upgrade & Familienziele

- Push-Prüfung direkt bei neu gespeicherter Chat-Nachricht; koaleszierte Läufe, fünfminütige Rückfallebene.
- Berechtigungsgeschützte Chat-Glocke mit Zähler, Aktualisierung etwa alle fünf Sekunden in sichtbarer Ansicht; keine Formular-Neurenderings.
- Freiwilliger Browser-Signalton je Konto/Gerät, Ruhezeiten respektiert. Handy-Ton über Geräteeinstellungen.
- Neue optionale gemeinsame Familienziele mit Zeitraum, Zielvorgabe, Belohnung, aggregiertem Fortschritt, Einlösen und Archiv.
- Erreichte Belohnungen werden einmal bestätigt und als Snapshot archiviert. Wochen-Challenge bleibt separat; keine Sterneabbuchung.
- Routineprotokoll-Aufbewahrung auf 180 Tage erweitert; keine rückwirkende Rekonstruktion.
- Startseite bleibt kompakt; Versionsabgleich 1.24.0.

Geprüft: 36 Python-Tests, JavaScript-Syntax, Frontend-Regressionstests, Python-Kompilierung, ZIP-Struktur. Kein Live-Test mit Home Assistant bzw. realem Handy.

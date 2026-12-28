# Family Hub 1.16.0 – Taschengeld- und Sparmanager

- Optionales Euro-Guthaben pro Kinderprofil, getrennt vom Sternesystem.
- Wöchentliche und monatliche Taschengeldbuchungen mit Fälligkeit und Schutz vor Doppelbuchungen.
- Einnahmen, Ausgaben, Sparziele mit reserviertem Betrag, Anfragen mit Elternfreigabe.
- Persönliche Berechtigungen serverseitig kontrolliert, keine Guthaben in der regulären Dashboard-Datenantwort.
- Responsive Ansicht über die Startseite ohne zusätzlichen Hauptmenüpunkt.
- Deaktivierung pausiert die automatische Zahlung, ohne Daten zu löschen.
- Version und Frontend-Cache-Key auf 1.16.0 erhöht.
- Keine Bankanbindung oder echten Geldtransaktionen; lokale Buchführung.

## Prüfung
21 isolierte Python-Tests und die JavaScript-Regressionstests (inklusive Taschengeldansicht und Betragsvalidierung) erfolgreich. Kein Test auf einer laufenden Home-Assistant-Installation.

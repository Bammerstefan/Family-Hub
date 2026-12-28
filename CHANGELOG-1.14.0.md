# Family Hub 1.14.0 – Digitales Familien-Pinnbrett

- Optionales Pinnbrett auf der Startseite ohne zusätzlichen Menüpunkt.
- Mitteilungen durch Administratoren und freigegebene Eltern, Empfängerauswahl, Anpinnen, Priorität und Ablaufdatum.
- Kinder erhalten nur aktive, eigene Mitteilungen ohne Status anderer Empfänger.
- Persönliche Lesebestätigungen und Statusübersicht für Eltern; Inhaltsänderungen setzen Bestätigungen zurück.
- Administratoren können ihr eigenes Elternprofil ausdrücklich zuordnen.
- Optionaler diskreter Handy-Hinweis mit Empfängerfreigabe, Ruhezeit und Duplikatschutz.
- Ausblenden bewahrt Inhalte, pausiert Pinnbrett-Benachrichtigungen.
- Manuelle Aktualisierung und reguläre Aktualisierung im Fünf-Minuten-Takt.
- Backend, Manifest und Frontend-Cache-Key auf 1.14.0.
- v1.15.0 geplant: Familienchat mit Direktnachrichten und optionalem Gruppenchat.

## Prüfung
16 isolierte Python-Handler-Tests, JavaScript-Tests für Pinnbrett, Cockpit, Haushalts-, Lern- und Urlaubsübersicht, Eingabeformulare und Rollen. Keine Änderungen an einer laufenden Home-Assistant-Installation.

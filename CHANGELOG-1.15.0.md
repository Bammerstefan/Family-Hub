# Family Hub 1.15.0 – Familienchat

- Optionaler Chat über die Startseite; keine zusätzliche Menüleiste.
- Direkte Nachrichten und Familiengruppen, Empfängerauswahl, Text/Emojis, Zeitstempel, ungelesene Nachrichten und Lesebestätigung.
- Geöffnete Chatansicht mit Fünf-Sekunden-Aktualisierung, ältere Nachrichten seitenweise abrufbar.
- Serverseitige Teilnehmer- und Identitätsprüfung; normale Zustandsantworten enthalten keine fremden Gesprächsinhalte.
- Elternfreigabe pro Kind, persönliches HA-Konto erforderlich; gemeinsam genutzter Tablet-Picker gesperrt.
- Administratoren verwenden ausdrücklich zugeordnetes eigenes Elternprofil; keine Ende-zu-Ende-Verschlüsselung.
- Optionale diskrete Handy-Hinweise mit Ruhezeit und Duplikatschutz.
- Lokal begrenzt auf 100 Unterhaltungen und die neuesten 300 Nachrichten je Unterhaltung.
- Deaktivieren bewahrt gespeicherte Gespräche; bei Freigabeentzug kein Zugriff und kein weiterer Versand in der betroffenen Gruppe.
- Backend, Manifest und Frontend-Cache-Key auf 1.15.0.

## Prüfung
18 isolierte Python-Handler-Tests sowie JavaScript-Tests für Chat, Pinnbrett, Cockpit, Haushalts-, Lern- und Urlaubsübersicht, Eingabeformulare und Rollen. Keine Änderungen an einer laufenden Home-Assistant-Installation.

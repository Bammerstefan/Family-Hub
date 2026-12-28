# 1.10.0 – Intelligentes Familiencockpit

- Optionale neue Startseiten-Sektion: **Familiencockpit → Cockpit einrichten**. Standardmäßig deaktiviert; bisherige Übersicht und alle bestehenden Daten bleiben erhalten.
- Eltern können das Cockpit für die ganze Familie oder eine ausgewählte Person anzeigen. Freigegebene Elternkonten beginnen mit ihrem verknüpften Elternprofil. Kinder sehen ausschließlich die bereits für ihr Konto freigegebenen eigenen Daten; eigener Schalter für die Kinderansicht. Tablet-Auswahl bleibt bestehen.
- Sieben separat sichtbare Bestandteile: Begrüßung und Datum, Tagesfortschritt, überfällige Aufgaben, Familientermine (heute und sechs weitere Tage, ausschließlich im Family Hub gespeicherte Termine), Geburtstags-Countdown, Wochenzusammenfassung (laufende Woche bis heute und vorige vollständige Woche) sowie Schnellzugriff.
- Tagesfortschritt zählt Zuweisungen pro Person: heute fällige Aufgaben, offene überfällige Aufgaben und heute abgeschlossene noch gespeicherte Aufgaben. Vergangene bereits abgeschlossene Aufgaben ohne heutigen Nachweis und zukünftige offene Aufgaben werden nicht in die Fortschrittsquote einbezogen. Unzugewiesene Aufgaben erscheinen im Familien-Überfällig-Bereich, nicht in der persönlichen Fortschrittsquote.
- Wochenzahlen stammen aus vorhandenen lokalen Abschluss- und Routine-Verläufen; keine Hochrechnung fehlender Historie, kein automatischer Push-Versand.
- Datenabgleich alle fünf Minuten bei aktivem, sichtbarem Cockpit auf der Startseite. Zeitgrenzen anhand der Home-Assistant-Zeitzone. Keine neuen Wetter-, Kalender- oder Cloud-Abfragen.
- Gemeinsame Einstellungen können Administratoren und freigegebene Eltern ändern. Kinder und Tablet-Konten können keine Freigaben ändern.
- Tests: sechs isolierte Python-Tests (einschließlich Elternrechte und Cockpit-Einstellungen), JavaScript-Cockpit-Test (Zeitzone, Fortschritt, Filterung, optionale Kacheln), Syntax- und ZIP-Prüfung. Kein Live-Test in Home Assistant.

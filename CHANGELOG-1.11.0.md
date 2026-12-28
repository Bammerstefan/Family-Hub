# Family Hub 1.11.0 – Haushalts- & Putzplan

- Optionaler Haushaltsplan im bestehenden Aufgabenbereich, standardmäßig deaktiviert.
- Hausarbeiten mit Raum, geschätzter Dauer und wiederverwendbaren Vorlagen.
- Feste Zuständigkeit oder geordnete Rotation nach jeder abgeschlossenen Wiederholung.
- Offene Aufgaben nach Raum, heute/überfällig und bis zu sieben Tage; geschätzte offene Minuten pro Person.
- Bestehende Aufgaben, Erinnerungen, Punkte, Wiederholungen und Kinderzugänge bleiben erhalten.
- Berechtigungen bleiben auf Administratoren und explizit freigegebene Eltern beschränkt; Kinder erhalten keine Rotationsliste.
- Ausblenden des Plans löscht oder pausiert keine bestehenden Aufgaben.
- Backend, Manifest und Frontend-Cache-Key auf 1.11.0.

## Prüfung
Isolierte Python-Handler-Tests für Rollen, Rotation, Punkte, Rückgängig und Metadaten; JavaScript-Tests für Cockpit und Haushaltsübersicht. Eine laufende Home-Assistant-Installation wurde nicht verändert.

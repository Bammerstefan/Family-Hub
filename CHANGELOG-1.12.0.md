# Family Hub 1.12.0 – Hausaufgaben- und Lernmanager

- Optionaler Lernmanager direkt im vorhandenen Reiter Schule & Kita, standardmäßig deaktiviert.
- Hausaufgaben, Tests, Schularbeiten und wiederkehrende Lernübungen pro Kind.
- Fach, Lernstoff, Termin, optionale Uhrzeit, geplante Minuten und Sterne.
- Elternübersicht mit Kinderfilter, offenen / überfälligen Einträgen, Prüfungsanzahl und Wochenfortschritt.
- Historische Lernabschlüsse werden mit Fach und geplanten Minuten gespeichert und bei Rückgängig entfernt.
- Kinder können eigene einmalige Lernaufgaben ohne Punkte erstellen; keine fremden Aufgaben oder selbst festgelegten Sterne.
- Lernaufgaben verwenden die bestehenden Aufgaben-Erinnerungen und das bestehende Punktesystem, keine separate Zeitmessung oder minutengenauer Alarm.
- Ausblenden löscht oder pausiert keine bestehenden Aufgaben.
- Bestehender Haushaltsplan und Familiencockpit bleiben erhalten.
- Backend, Manifest und Frontend-Cache-Key auf 1.12.0.

## Prüfung
11 isolierte Python-Handler-Tests für Rollen, Aufgaben, Haushaltsrotation, Lernaufgaben, Punkte, Rückgängig und Wiederholungen. JavaScript-Tests für Cockpit, Haushalts- und Lernübersicht, Formular-Payloads sowie rollenbezogene Darstellung. Keine Änderungen an einer laufenden Home-Assistant-Installation.

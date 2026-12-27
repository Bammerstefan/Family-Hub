# 1.9.3 – Elternzugang ohne Home-Assistant-Administratorrechte

- Administratoren können einem verknüpften Elternprofil ausdrücklich die Familienverwaltung freigeben.
- Einstellungen → Familienkonten & Elternfreigabe → Familienkonten anzeigen → Elternprofil → Elternzugang freigeben. Bereits verknüpfte Konten müssen nicht neu angelegt werden. Eltern anschließend Family Hub neu laden.
- Freigegebene Eltern können Aufgaben erstellen, bearbeiten, zuweisen, abhaken und löschen; interne Termine, Routinen, Schul-/Dienstpläne, Familienlisten, Punkte und Belohnungen verwalten. Bereits für den Family Hub ausgewählte externe HA-Kalender sind lesbar.
- Kontenzuordnung, Elternfreigaben, Familienprofilrollen, Tablet-Einstellungen, Auswahl externer HA-Kalender, Push-Zielkonfiguration, Lizenzverwaltung und Backup bleiben HA-Administratoren vorbehalten. Eltern erhalten keine zusätzlichen HA-Rechte. Bestehende Kinder- und Tablet-Zugänge werden nicht automatisch freigeschaltet.
- Freigaben werden an HA-Konto-ID und Profil-ID gebunden. Bei Widerruf, geänderter Kontozuordnung, Löschung oder Wechsel zu Kinderprofil wird der Zugriff entzogen. Bestehende Daten bleiben erhalten.
- Aufgaben-Speicherantworten behalten Rolle und sichtbare Daten bei, ohne den Lizenz-Token weiterzugeben.
- Fünf isolierte Berechtigungstests (inklusive echter Aufgaben-Handler), Python-Kompilierung und JavaScript-Syntaxprüfung bestanden. Live-Test nach Installation erforderlich.

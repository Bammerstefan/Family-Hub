# Family Hub 1.13.0 – Familien-, Urlaubs- und Ferienmanager

- Optionaler Urlaubsmanager im vorhandenen Kalender, standardmäßig deaktiviert.
- Familienurlaub, Ausflüge und bestätigte Elternurlaubszeiträume mit Datum, Ort, Teilnehmern, Notizen und Countdown.
- Ferienübersicht für die nächsten 90 Tage aus den bestehenden Schulferien und Abwesenheiten.
- Vorschau gemeinsamer dienst- und schulfreier Tage für 30 Tage; fehlende Pläne bleiben unbekannt, Nachtdienste werden berücksichtigt.
- Elternurlaub überschreibt regelmäßige Schichten und unterdrückt deren Dienst-Erinnerungen, ohne Schichten zu löschen. Explizite Tagesänderungen bleiben vorrangig.
- Jahresübersicht eindeutiger Urlaubskalendertage; kein Resturlaubs- oder Urlaubsanspruchsrechner.
- Reise-/Ausflugspacklisten aus Vorlagen, Fortschrittsanzeige, Verknüpfung zu bestehenden Listen. Kein Duplikat bei erneutem Anlegen; eigenständige Listen bleiben beim Löschen einer Reise erhalten.
- Kinder erhalten nur zugewiesene Termine und freigegebene Listen. Elternfreigaben bleiben unverändert.
- Ausblenden entfernt oder pausiert keine bestehenden Termine, Urlaubszeiträume oder Listen.
- Backend, Manifest und Frontend-Cache-Key auf 1.13.0.

## Prüfung
13 isolierte Python-Handler-Tests für Rollen, Aufgaben, Haushaltsrotation, Lernaufgaben, Urlaubszeiträume, Dienstplan-Priorität, Checklisten und Kinderfreigaben. JavaScript-Tests für Cockpit, Haushalts-, Lern- und Urlaubsübersicht, Eingabeformulare, Countdown, Jahreszählung und gemeinsame freie Tage. Keine Änderungen an einer laufenden Home-Assistant-Installation.

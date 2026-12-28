# BamLabs Family Hub v0.3.4 – Versionsabgleich und Aktualisieren

**Dieses Update ersetzt v0.3.3 vollständig.** Familienmitglieder, Aufgaben und Termine bleiben in Home Assistants `.storage` erhalten.

## Neu
- Schaltfläche **🔄 Aktualisieren** oben rechts. Sie lädt die Browseransicht mit einem neuen URL-Parameter, um einen veralteten Seiten-Cache zu umgehen.
- Anzeige der **Frontend- und Backend-Version** direkt oben. Bei Abweichung erscheint ein Hinweis.
- Bestehender Kalender-Assistent aus v0.3.3 bleibt enthalten.

**Wichtig:** Der Button lädt nur die Oberfläche neu, er installiert keine neuen Versionen aus GitHub. Ein neues Release muss zunächst über **Home Assistant → Marketplace → Andere Version installieren** beziehungsweise das angebotene Update installiert werden. Danach Home Assistant vollständig neu starten und den Aktualisieren-Button benutzen.

## Installation
1. Home-Assistant-Backup erstellen.
2. Ordner `custom_components/bamlabs_family_hub` durch die Dateien aus dem ZIP ersetzen. Die übrigen Integrationen und `.storage` nicht löschen.
3. Home Assistant vollständig neu starten.
4. Family Hub öffnen, Versionsangaben oben rechts vergleichen und ggf. 🔄 Aktualisieren anklicken.

Getestet: Python-Kompilierung, JavaScript-Syntaxprüfung und ZIP-Struktur. Kein Live-Test in Home Assistant.

## v0.3.5
- Kalender einer Person zuweisen: Anzeigen der importierten Termine in deren Familienfarbe.
- Home-Assistant-Kalender werden weiterhin nur lesend eingebunden; Google Calendar muss zuerst über Home Assistant eingerichtet werden.
- Daten aus 0.3.4 bleiben im vorhandenen Home-Assistant-Speicher.

## v0.3.6 – Kinderansicht am Handy
- Persönliche Übersicht mit offenen, erledigten und heute fälligen Aufgaben.
- Überfällige Aufgaben deutlich markieren.
- Erledigte Aufgaben im Aufgaben-Tab anzeigen und bei Bedarf wieder öffnen.
- Auf „Mein Tag“ nur die nächsten fünf anstehenden Termine darstellen.
- Größere Touchflächen für Aufgaben und Buttons auf kleinen Displays.
- Die bisherigen QR-Codes und Home-Assistant-Benutzerrechte bleiben unverändert.
- Nur lokale Daten; importierte Google-Termine werden weiterhin ausschließlich im Elternkalender angezeigt.

## Version 0.3.9
- Kalenderauswahl und Personenzuordnung gesammelt unter Einstellungen → Home-Assistant-Kalender einblenden.
- Kalender zeigt nur noch eine Schaltfläche zu den Kalender-Einstellungen.
- Elternübersicht: erledigte/offene/überfällige Aufgaben pro Person mit Fortschrittsbalken.
- Aufgabenansicht: nach Familienmitglied filtern.
- Aufgaben und Termine bleiben im lokalen HA-Speicher unverändert.


## v0.3.11 – Wochenplan
Der Eltern-Menüpunkt „Wochenplan“ zeigt sieben Tage mit Aufgaben und Terminen. Aufgaben ohne Fälligkeitsdatum bleiben in der Aufgabenliste.


## Neu in v0.3.12: Erinnerungen
Unter Einstellungen → Aufgabenerinnerungen aktivieren. Täglich zur gewählten Uhrzeit
erscheint eine Home-Assistant-Benachrichtigung mit heute fälligen und optional überfälligen Aufgaben.
Mit „Test-Erinnerung“ lässt sich die Funktion manuell prüfen. Kein Handy-Push.


## PRO-Vorschau v1.4.0
Abzeichen sind pro Kind freiwillig aktivierbar. Für einen öffentlichen Verkauf ist die BamLabs-Lizenzprüfung noch einzubauen.

## v1.9.3 – Elternzugang

Unter **Einstellungen → Familienkonten & Elternfreigabe → Familienkonten anzeigen** kann ein HA-Administrator beim bereits verknüpften Elternprofil **Elternzugang freigeben** wählen. Das Konto bleibt ein normales Home-Assistant-Konto. Die Elternansicht bietet Aufgaben und Zuweisungen, interne Termine, Routinen, Schule, Dienstplan, Listen, Punkte und Belohnungen; vorhandene externe Familienkalender sind lesbar. Die Freigabe ist widerrufbar. Kinder- und Tablet-Rechte bleiben wie zuvor; Konto-, Rollen-, Integrations-, Lizenz- und Backupverwaltung bleiben Administratoren vorbehalten. Vor dem Update ein Backup anlegen, Dateien ersetzen, HA neu starten und Family Hub aktualisieren. Siehe CHANGELOG-1.9.3.md.

## v1.10.0 – Intelligentes Familiencockpit

Auf der Startseite unter **Familiencockpit → Cockpit einrichten** aktivieren und einzelne Kacheln sowie die Kinderansicht auswählen. Die bestehende Startseite bleibt unverändert verfügbar. Die neue Übersicht nutzt ausschließlich vorhandene Familiendaten und die bestehende Rechteverwaltung. Tagesfortschritt bezieht sich auf heute fällige Aufgaben, überfällige offene Aufgaben sowie heute abgeschlossene noch gespeicherte Zuweisungen, nicht auf alle jemals erledigten Aufgaben. Die Wochenübersicht aktualisiert sich automatisch aus lokalen Verlaufsdaten (keine zusätzliche Push-Nachricht). Kommende Termine umfassen intern gespeicherte Family-Hub-Termine; externe Kalender bleiben in der vorherigen Kalenderansicht. Siehe CHANGELOG-1.10.0.md.

## v1.11.0 – Haushalts- & Putzplan

Unter **Aufgaben & Haushalt → Haushaltsplan aktivieren** erscheint der optionale Plan. Über Vorlagen oder eine eigene Haushaltsaufgabe werden Raum, geschätzte Minuten, erste Fälligkeit, Wiederholung, Punkte und Zuständigkeit festgelegt. Bei wechselnder Zuständigkeit mindestens zwei Personen in der gewünschten Reihenfolge auswählen. Nach Abschluss wird die nächste reguläre Fälligkeit mit der nächsten Person angelegt. Mehrere feste Zuständige müssen weiterhin alle abhaken. Kinder sehen die ihnen aktuell zugewiesene Aufgabe wie gewohnt; die Verwaltung bleibt Eltern mit Freigabe und Administratoren vorbehalten.

Der Plan zeigt offene Arbeiten nach Raum sowie den Aufwand der bis einschließlich sechs Tage nach heute fälligen und überfälligen Zuweisungen. Bereits erledigte und undatierte Aufgaben zählen nicht in diesen Aufwand hinein. Eine gemeinsame Aufgabe zählt mit ihrer vollen Dauer pro zugewiesener Person. Es wird keine Prognose zukünftiger, noch nicht erzeugter Wiederholungen abgegeben. Mit „Plan ausblenden“ bleiben bestehende Aufgaben und Wiederholungen aktiv. Es wird nichts automatisch angelegt, bevor eine Vorlage oder Aufgabe gespeichert wurde.

## v1.12.0 – Hausaufgaben- und Lernmanager

Unter **Schule & Kita → Lernmanager aktivieren** erscheint der optionale Lernbereich, ohne zusätzlichen Menüpunkt. Eltern und Administratoren legen pro Kind Hausaufgaben, Tests, Schularbeiten oder Lernübungen an. Fach, Beschreibung, Fälligkeit, optionale Plan-Uhrzeit, geplante Dauer und Sterne sind einstellbar. Lernübungen können wiederkehren. Kinder können eigene einmalige Lernaufgaben eintragen, aber keine Punkte festlegen und keine anderen Kinder auswählen. Vorhandene Aufgaben können weiterhin im normalen Aufgabenbereich abgehakt werden.

Die Wochenübersicht zeigt den Anteil erledigter, in der aktuellen Kalenderwoche fälliger Lernaufgaben sowie die seit Wochenbeginn gespeicherten Abschlüsse und deren geplante Minuten pro Fach. Geplante Minuten sind keine gemessene Lernzeit. Rückgängig gemachte Abschlüsse verschwinden aus der Auswertung. Die vorhandenen Aufgaben-Erinnerungen berücksichtigen fällige Lernaufgaben, sofern konfiguriert; die optionale Uhrzeit wird in der Erinnerung angezeigt, löst aber keinen eigenen minutengenauen Alarm aus. Prüfungen sind datierte Aufgaben, keine separaten Kalenderereignisse. Beim Ausblenden des Lernmanagers bleiben bereits erstellte Aufgaben, Wiederholungen und Erinnerungen aktiv. 

## v1.13.0 – Familien-, Urlaubs- und Ferienmanager

Unter **Kalender → Urlaubsmanager aktivieren** erscheint die optionale Urlaubsübersicht. Familienurlaub und Ausflüge werden als ganztägige Kalendertermine mit Teilnehmern, Reiseziel und Notizen gespeichert. Der Countdown zeigt die nächste laufende oder kommende Reise bzw. den nächsten Ausflug. Kinder sehen ausschließlich die ihnen zugeordneten Termine. Mit einem Klick kann für eine Reise eine eigene, bearbeitbare Packliste aus einer Vorlage erzeugt werden. Der Fortschritt wird im Urlaubsmanager angezeigt; Freigaben lassen sich separat unter **Listen** verwalten. Die Liste bleibt erhalten, wenn der Termin gelöscht oder verändert wird.

Ein bestätigter Elternurlaub wird als ganztägiger Kalenderzeitraum gespeichert und ersetzt im Dienstplan die regelmäßige Schicht für die ausgewählten Eltern, einschließlich der Dienst-Erinnerung. Bereits eingetragene einzelne Tagesänderungen haben immer Vorrang. Beim Löschen des Urlaubs wird der unveränderte regelmäßige Dienstplan wieder wirksam. Familienreisen und Ausflüge allein verändern keine Schul- oder Dienstpläne. Die Jahresübersicht zählt eindeutige Urlaubskalendertage einschliesslich einzelner Urlaubs-Tagesänderungen, nicht arbeitsrechtliche Urlaubsansprüche oder Resturlaub.

Die Vorschau für die nächsten 30 Tage zeigt gemeinsame dienst- und schulfreie Tage nach den vorhandenen Plänen. Fehlende Pläne gelten als unbekannt; Nachtdienste, Krankenstand und bekannte Verpflichtungen gelten nicht als frei. Persönliche Termine, externe Kalender und Hausaufgaben werden nicht in die Frei-Berechnung einbezogen. Die Ferienübersicht nutzt vorhandene manuelle Abwesenheiten sowie konfigurierte und bereits abgerufene automatische Schulferien/Feiertage für 90 Tage. Durch Ausblenden werden weder Termine, Urlaubszeiten im Dienstplan noch Packlisten gelöscht oder pausiert.

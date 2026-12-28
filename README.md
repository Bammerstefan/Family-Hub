# Aktuell: BamLabs Family Hub 1.24.0 – Chat-Upgrade & gemeinsame Familienziele

## Chat
- Neue Chat-Nachrichten stoßen unmittelbar nach dem Speichern einen Handy-Push-Prüflauf an. Der bisherige Fünf-Minuten-Takt bleibt als Rückfallebene für Ruhezeiten, Fehler und noch nicht gesendete Hinweise. Eine sofortige Zustellung hängt von Home Assistant, App und Handy ab.
- Die Glocke oben rechts ist bei aktiviertem Chat mit berechtigtem persönlichem Profil sichtbar und öffnet direkt den Familienchat. Anzahl ungelesener Chatnachrichten wird bei sichtbarem Family Hub etwa alle fünf Sekunden per kleiner Statusabfrage aktualisiert, ohne Formulare neu aufzubauen.
- **Chat → Chat-Ton**: Optionaler kurzer Signalton auf dem gerade verwendeten Browser/Gerät, standardmäßig aus. Nach einem Neuladen ist aufgrund von Browser-Autoplay-Regeln ggf. erst ein Klick nötig. Kein Hintergrundton bei geschlossenem Family Hub oder während Ruhezeiten. Handy-Push-Ton richtet sich nach den Benachrichtigungseinstellungen des Handys.
- Für Handy-Push weiterhin unter Einstellungen → Erinnerungen aufs Handy das Gerät zuordnen und unter Benachrichtigungszentrale → Familienchat individuell aktivieren.
- Push-Hinweise bleiben allgemein, ohne Absender oder privaten Nachrichtentext. Persönliche Konten und Kinderfreigaben bleiben unverändert; gemeinsame Tablet-Profile erhalten keinen privaten Chat.

## Gemeinsame Familienziele
- Optionales Modul unter **Mehr → Familienziele**, außerdem in der Familienstatistik; freigegebene Kinder sehen gemeinsame Fortschritte unter Erfolge bzw. Mehr. Keine weiteren Startseiten-Karten.
- Mehrere gemeinsame Ziele mit Namen, Start- und Enddatum (1–90 Tage), Zielanzahl (1–5000), erledigten Aufgaben, Routine-Schritten oder beidem und frei wählbarer Belohnung (z. B. gemeinsamer Ausflug).
- Fortschritt wird aus vorhandenen Abschluss- und Routineprotokollen berechnet; jeder erfasste Erfolg zählt nur einmal je Ziel. Ziele können überlappen; ein Erfolg kann zu mehreren Zielen beitragen. Keine persönliche Rangliste und keine Abbuchung von Sternen.
- Nur Eltern mit persönlichem Konto bzw. Administratoren erstellen, archivieren oder bestätigen eine erreichte Belohnung. Einlösbar bis 30 Tage nach dem Zielende; die Bestätigung friert den erreichten Stand ein. Archivierung und Deaktivierung löschen keine Daten. Routineprotokolle bleiben künftig bis 180 Tage erhalten, damit Ziele mit Einlösefrist vollständig auswertbar sind. Bereits vergangene nicht aufgezeichnete Erfolge werden nicht rekonstruiert.
- Bestehende Wochen-Challenge, Belohnungen, Chats, gespeicherte Aufgaben und Einstellungen bleiben bestehen. Keine Datenmigration oder Löschung.

# BamLabs Family Hub 1.23.0 – Geburtstage & Geschenkplaner

- Öffnen über **Mehr → Geburtstage & Geschenke** oder den Geburtstagsbereich unter Familie. Optional aktivieren; keine neuen Karten auf der Startseite.
- Geburtstagsübersicht mit Countdown, vorausgefülltem Datum (Schaltjahr: 28. Februar wie bisher) und direkter neuer Geschenkplanung.
- Plane Geschenke für Familienmitglieder und andere Anlässe wie Weihnachten oder Feiertage. Optionales Budget und Preise in Euro, Status Idee/Geplant/Gekauft/Verpackt/Verschenkt, Notizen, Summe bekannter Preise, gekaufte Ausgaben und Budgetabweichung. Fehlende Preise werden ausdrücklich ausgewiesen. Kein Zugriff auf Bankkonten, keine Buchhaltung.
- Persönliche Pläne werden serverseitig getrennt nach Home-Assistant-Konto gespeichert. Persönliche Eltern-/Administratorkonten dürfen nur ihre eigenen Pläne lesen und ändern. Kein gemeinsamer Tablet-Login, keine Kinderkonten, keine Ausgabe der Pläne in der allgemeinen Zustands-API oder auf der Startseite. **Nicht verschlüsselt:** HA-Administratoren mit Zugriff auf Speicher oder Sicherungen können Pläne lesen; kein gemeinsames Administratorkonto verwenden.
- Pläne können bearbeitet, archiviert, reaktiviert und gelöscht werden. Deaktivieren blendet den Planer für alle aus, löscht aber keine Pläne. Vorhandene Geburtstagserinnerungen bleiben unverändert; keine zusätzlichen Geschenk-Push-Nachrichten.
- Vorhandene Aufgaben, Personen, Nachrichten, Termine und Einstellungen bleiben im bisherigen Speicher. Keine Migration oder Datenlöschung bei Installation.

# BamLabs Family Hub 1.22.0 – Checklisten und Aufgabenpakete

- **Aufgaben → Neue Aufgabe / Bearbeiten → Checkliste (optional):** bis zu 30 Schritte, einer pro Zeile. In der Aufgabenkarte die Checkliste mit der Fortschrittsanzeige öffnen und einzelne Schritte abhaken. Danach die Gesamtaufgabe erledigen; erst dann werden die eingestellten Sterne vergeben.
- Bei mehreren Personen hat jede ihren eigenen Fortschritt; Kinder können nur ihre eigenen Schritte ändern.
- **Mehr → Aufgaben-Vorlagen:** Checklisten in wiederverwendbaren Aufgabenpaketen speichern. Neue Beispielvorlage „Schule & Abendroutine“. Bei der Übernahme Datum und Personen auswählen. Bestehende eigene Vorlagen bleiben unverändert.
- Tägliche, wöchentliche und monatliche Wiederholung (auch zweiwöchentlich und jährlich): nach Abschluss aller Zuständigen wird die nächste fällige Aufgabe mit leeren Häkchen angelegt. Überfällige Aufgaben bleiben offen; es entstehen keine automatischen Nachhol-Listen.
- Begonnene oder erledigte Checklisten lassen sich nicht strukturell ändern; bei Bedarf neue Aufgabe anlegen. Erledigte Aufgaben können über den vorhandenen Wiederöffnen-Mechanismus korrigiert werden, sofern die nächste Wiederholung noch nicht begonnen wurde.
- Startseite bleibt kompakt; neue Schritte sind einklappbar. Keine automatische Löschung oder Migration vorhandener Aufgaben, Nachrichten, Termine oder Vorlagen. Speicherordner in Home Assistant beibehalten.

# BamLabs Family Hub 1.21.1 – kompakte Startseite

- Die Tagesübersicht und offenen Aufgaben stehen wieder direkt oben.
- Pinnbrett, Nachrichten, Taschengeld, Haustiere, Dokumente, Wochenrückblick, Aufgabenvorlagen und Cockpit sind über **Mehr** erreichbar. Nur berechtigte Profile sehen die jeweiligen Funktionen.
- Ungelesene Nachrichten und Pinnbrett-Einträge werden am Menüpunkt Mehr angezeigt.
- Ein ausdrücklich aktiviertes Cockpit bleibt weiter unten auf der Startseite sichtbar.
- Dieses Update ändert nur die Darstellung und Navigation, nicht die gespeicherten Daten. Bei einer Aktualisierung die bestehende Konfiguration und den Home-Assistant-Speicher beibehalten.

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

## v1.14.0 – Digitales Familien-Pinnbrett

Auf der **Startseite → Pinnbrett aktivieren** erscheint das optionale Familien-Pinnbrett. Administratoren und freigegebene Eltern erstellen Mitteilungen mit Betreff, Text, Empfängern, Priorität, Anpinnen und optionalem Ablaufdatum (einschließlich). Kinder sehen ausschließlich ihre eigenen aktiven Nachrichten und können persönlich Lesebestätigung geben. Eltern sehen alle Pinnbrett-Mitteilungen, inklusive Empfängerstatus und abgelaufenen Nachrichten. Eine inhaltliche Änderung setzt die Lesebestätigung zurück. Nicht zugeordnete Administratoren können unter Mein Elternprofil ihr eigenes Elternprofil für Lesebestätigungen auswählen. Mitteilungen bleiben beim Ausblenden gespeichert; Handy-Hinweise pausieren.

Optionaler Handy-Hinweis: Unter Einstellungen → Benachrichtigungszentrale die Kategorie Pinnbrett-Mitteilungen beim gewünschten Empfänger aktivieren, Handy zuordnen und Push aktivieren. Beim Schreiben einer Mitteilung den Versand auswählen. Der vorhandene Fünf-Minuten-Takt berücksichtigt Ruhezeiten, Ablaufdatum und bereits gelesene oder benachrichtigte Empfänger. Eine Nachricht enthält nur einen allgemeinen Hinweis, nicht ihren Betreff oder Inhalt. Die Startseite aktualisiert sich bei geöffneter Ansicht im vorhandenen Fünf-Minuten-Takt, zusätzlich per Aktualisieren im Pinnbrett. Kein Echtzeit-Chat.

### Geplant: v1.15.0 – Familienchat

Private Direktunterhaltungen zwischen Familienmitgliedern, optional Familien-Gruppenchat, eigene Nachrichtenansicht, ungelesene Nachrichten, Zeitstempel, Lesebestätigung und optionale Handy-Hinweise. Berechtigungen, Kinderfreigaben und der tatsächliche Benutzerbezug werden serverseitig getrennt vom Pinnbrett verwaltet. Der Familienchat ist nicht Bestandteil von 1.14.0.

## v1.15.0 – Familienchat

Auf der **Startseite → Familienchat einrichten** das optionale Chatmodul aktivieren. Eltern wählen ausdrücklich aus, welche Kinder teilnehmen dürfen; Kinder benötigen ein eigenes, dem Profil zugeordnetes Home-Assistant-Konto. Die gemeinsam genutzte Tablet-Profilauswahl ist kein persönliches Login und deshalb für private Chatnachrichten gesperrt. Administratoren wählen unter Chat-Einstellungen ihr eigenes Elternprofil (dieselbe Zuordnung wie bei Pinnbrett-Lesebestätigungen). Freigegebene Elternkonten verwenden ihre vorhandene Kontozuordnung. 

Unter **Nachrichten öffnen** kann eine Person für eine Direktnachricht oder mehrere Empfänger für eine Gruppe ausgewählt werden. Eine Unterhaltung pro Teilnehmerkombination; für andere Teilnehmer eine neue Unterhaltung erstellen. Nachrichten, Emojis, Zeitstempel, ungelesene Nachrichten und Lesebestätigungen sind integriert. Die geöffnete Chatansicht aktualisiert sich alle fünf Sekunden, die Startseiten-Anzeige mit dem bestehenden Fünf-Minuten-Takt. Das Öffnen einer Unterhaltung bestätigt den geladenen Lesestand. Ältere Nachrichten sind seitenweise abrufbar. Die lokale Speicherung ist auf 100 Unterhaltungen und die jeweils letzten 300 Nachrichten pro Unterhaltung begrenzt; ältere Nachrichten werden bei neuen Nachrichten automatisch entfernt. Beim Deaktivieren bleiben die gespeicherten Verläufe erhalten. Bei Entzug einer Freigabe endet der Zugriff dieses Profils; andere Teilnehmer können dessen bisherigen Gesprächsverlauf weiter ansehen, aber nicht mehr in dieser Teilnehmergruppe senden.

Optionaler Handy-Hinweis unter Einstellungen → Benachrichtigungszentrale → Familienchat. Erfordert aktivierte Push-Funktion und zugeordnetes Handy. Der Fünf-Minuten-Takt berücksichtigt Ruhezeit, bereits gelesene und benachrichtigte Nachrichten; auf dem Sperrbildschirm erscheint nur ein allgemeiner Hinweis.

**Datenschutz:** Die Chat-WebSocket-Endpunkte liefern nur Unterhaltungen des jeweils authentifizierten Profils, keine fremden Chatverläufe über die normale Family-Hub-Ansicht. Der Chat ist nicht Ende-zu-Ende-verschlüsselt; Home-Assistant-Administratoren mit Zugriff auf lokale Storage-Dateien, die Admin-Profilzuordnung oder vollständige Sicherungen haben weitergehende Zugriffsmöglichkeiten. Nicht als vertraulichen Chat gegenüber dem Systemadministrator verstehen.

### Geplant: v1.16.0 – Taschengeld- und Sparmanager
Optionale Taschengeldplanung, Buchungen und Guthaben pro Kind mit Elternfreigaben, ergänzend zum bestehenden Sternesystem und den PRO-Sparzielen.

## v1.16.0 – Taschengeld- und Sparmanager

Auf der **Startseite → Taschengeld einrichten → Taschengeld aktivieren** erscheint der optionale Sparmanager. Administratoren und freigegebene Eltern wählen ein Kinderprofil aus und verwalten dessen Euro-Guthaben. Die bisherigen Sterne, Punkte und Belohnungen bleiben unverändert.

- Einnahmen und Ausgaben mit Betrag und Verwendungszweck; die letzten 100 Buchungen je Kind sind mit Datum und Guthaben nach Buchung sichtbar. Das vollständige Buchungsjournal bleibt lokal gespeichert (maximal 10.000 Buchungen je Kind).
- Automatische Gutschrift wöchentlich oder monatlich, mit Betrag und erstem Fälligkeitstag. Monatsrhythmen behalten ihren ursprünglichen Kalendertag; in kürzeren Monaten wird am Monatsende gebucht. Der vorhandene Fünf-Minuten-Takt prüft fällige Zahlungen. War HA ausgeschaltet, werden fällige Tage bei aktiviertem Modul nachgeholt. Bei bewusst deaktiviertem Modul werden inzwischen vergangene Fälligkeiten beim erneuten Aktivieren übersprungen.
- Sparziele mit Zielbetrag, Fortschritt und reserviertem Guthaben (maximal 30 pro Kind). Eine Reservierung ist keine zusätzliche Einnahme: Sie reduziert das frei verfügbare Guthaben, nicht das Gesamtguthaben. Löschen eines Sparziels gibt dessen Reservierung wieder frei.
- Kinder können mit ihrem persönlichen zugeordneten Home-Assistant-Konto ausschließlich ihre eigenen Beträge ansehen und einen Ausgabenwunsch stellen. Eltern genehmigen oder lehnen ab; nur die Genehmigung bucht den Betrag einmalig ab. Nicht ausreichendes frei verfügbares Guthaben verhindert die Buchung. Maximal 30 offene und 500 gespeicherte Anfragen pro Kind; die Ansicht zeigt offene sowie die letzten 30 erledigten Anfragen.
- Die gemeinsame Tablet-Profilauswahl ist für diese persönlichen Daten gesperrt. Die Ansicht kann über Aktualisieren neu geladen werden. Die Daten bleiben bei Deaktivierung erhalten; die automatische Buchung pausiert.

Das Modul ist eine rein lokale Buchführung in Euro; es überweist kein Geld, verbindet sich mit keiner Bank und verwaltet keine echten Bankkonten. Administratoren können die Daten mit der vorhandenen vollständigen Sicherung exportieren. Ein bestehender Sternestand wird nicht in Euro umgerechnet.

### Geplant: v1.17.0 – Haustiermanager
Optionale Haustierprofile, Fütterungs- und Pflegeroutinen, Aufgabenverteilung, Terminübersicht und Erinnerungen.

## v1.17.0 – Haustiermanager

Auf **Startseite → Haustiermanager einrichten → Haustiermanager aktivieren** können Eltern und Administratoren Tierprofile mit Name, Tierart/Rasse und optionalem Foto anlegen. Ein lokales JPG/PNG/WebP-Foto wird im Browser auf höchstens 320 Pixel Kantenlänge verkleinert und als JPG gespeichert. Es wird kein externer Bilddienst benutzt.

Pro Tier werden Fütterung, Spaziergänge, Pflege, Tierarzt-, Impf- oder sonstige Termine als Aufgaben angelegt. Eine Aufgabe hat Datum, optionale Uhrzeit, Wiederholung (einmalig, täglich oder wöchentlich), Notiz und mindestens eine zuständige Person. Auch mehrere Personen können dieselbe Aufgabe übernehmen; pro Fälligkeit wird sie nur einmal erledigt. Kinder sehen nur freigegebene Aufgaben und zugehörige Tiere; sie können Aufgaben auch über ihre ausgewählte gemeinsame Tablet-Ansicht abhaken. Eltern können alle Aufgaben verwalten. Erledigungen enthalten Person, Datum und Aufgabennamen; Kinder sehen ihre eigenen Erledigungen. Eine heutige Erledigung kann von der ausführenden Person oder von Eltern rückgängig gemacht werden.

Einmalige Termine bleiben bis zum Abhaken offen. Wiederkehrende Aufgaben gelten für den jeweiligen Fälligkeitstag; ausgefallene Wiederholungen werden nicht automatisch nachgeholt oder als erledigt markiert. Ist bereits ein Verlauf vorhanden, für einen neuen Rhythmus eine neue Aufgabe anlegen und die alte archivieren. Archive erhalten den Verlauf. Termine erscheinen im Haustiermanager, nicht automatisch im allgemeinen Familienkalender. Impf- und Tierarzttermine werden manuell nach den Angaben des Tierarztes eingetragen; es gibt keine automatische medizinische Empfehlung.

Handy-Hinweise: Gerät zuordnen und Push einschalten, unter **Einstellungen → Benachrichtigungszentrale → Haustieraufgaben** für die gewünschte Person aktivieren und bei der einzelnen Aufgabe die Erinnerung auswählen. Der vorhandene Fünf-Minuten-Takt prüft fällige offene Aufgaben ab der eingetragenen Uhrzeit bzw. ab Tagesbeginn. Ruhezeiten werden berücksichtigt. Pro zuständiger Person und Fälligkeit wird einmal benachrichtigt; auf dem Sperrbildschirm erscheint ein allgemeiner Hinweis. Wird eine wiederkehrende Aufgabe während der ganzen Fälligkeit nicht geprüft oder angezeigt, erfolgt keine nachträgliche Erinnerung. Termin und Erinnerung sind keine Garantie einer tatsächlichen Fütterung oder medizinischen Versorgung.

Das Modul ist standardmäßig deaktiviert und bewahrt beim Ausschalten alle Daten; Hinweise pausieren. Maximal 20 Tierprofile, 300 Aufgaben und 30.000 Erledigungen; die letzten 100 Erledigungen sind in der Ansicht sichtbar. Die vollständigen Daten sind in der lokalen HA-Sicherung enthalten. Bestehende Sterne, Taschengeld und Familienchat bleiben unverändert.

### Geplant: v1.18.0 – Familien-Dokumentenmappe
Optionale Ablage für wichtige Familieninformationen, Dokumenten-Verweise, Ablaufdaten und Erinnerungen, mit Elternfreigaben.

## v1.18.0 – Familien-Dokumentenmappe

Unter **Startseite → Dokumentenmappe einrichten → Dokumentenmappe aktivieren** erscheint die optionale Übersicht für wichtige Familieninformationen. Kategorien: Ausweise/Reisepässe, Versicherungen, Kontakte, Schule/Kita, Fahrzeuge, Wohnen und Sonstiges. Pro Eintrag gibt es Bezeichnung, zugeordnetes Familienmitglied (optional), Ablaufdatum (optional), Ablageort beziehungsweise Dokumentenverweis, Kontaktname, Telefon, E-Mail und Notiz. Suche, Kategorienfilter, Archiv und Status (innerhalb 30 Tagen fällig, abgelaufen, ohne Ablaufdatum) erleichtern die Übersicht. Einträge können archiviert, reaktiviert oder dauerhaft aus der aktuellen Datenbank entfernt werden. Frühere HA-Sicherungen werden dabei nicht verändert.

**Datenschutz:** Die Mappe ist ausdrücklich eine lokale Verweisliste, kein verschlüsselter Dokumententresor. Keine Dateien, Ausweisnummern, PINs, Passwörter oder andere geheime Daten eingeben. Verweise werden nur als Text dargestellt; kein externer Dienst wird aufgerufen. Administratoren und freigegebene Elternkonten können alle Einträge verwalten. Kinder dürfen ausschließlich einzelne explizit freigegebene, nicht archivierte Einträge in ihrem persönlich zugeordneten HA-Konto lesen. Das gemeinsame Tablet-Profil ist gesperrt. Die Daten werden separat angefragt, nicht in der normalen Family-Hub-Dashboard-Antwort übertragen. Systemadministratoren mit Zugriff auf lokale Storage-Dateien und vollständige Backups können die Daten lesen. Maximal 300 Einträge; bei Deaktivierung bleiben die Daten erhalten und Erinnerungen pausieren.

**Ablauferinnerungen:** Pro Eintrag 7, 14, 30, 60 oder 90 Tage Vorlauf wählen und Empfänger angeben. Eltern sowie ausdrücklich zum Lesen freigegebene Kinder können ausgewählt werden. Unter Einstellungen → Benachrichtigungszentrale → Dokumentenmappe muss die Kategorie pro Empfänger aktiviert, ein Handy zugeordnet und Push aktiviert sein. Der bestehende Fünf-Minuten-Takt prüft fällige oder bereits überschrittene Ablaufdaten und berücksichtigt Ruhezeiten. Pro Ablaufdatum und Empfänger wird nur eine allgemeine Benachrichtigung ohne Titel oder Dokumenteninhalt versendet. Beim Ändern des Ablaufdatums beginnt ein neuer Erinnerungszyklus. Archivierte Einträge werden nicht erinnert. Ablaufdaten werden manuell eingegeben; das Modul prüft keine rechtliche Gültigkeit oder amtliche Vorschrift.

### Geplant: v1.19.0 – Familien-Wochenübersicht zum Drucken
Persönlich anpassbare Wochenübersicht mit einem gemeinsamen Familienplan, Terminen, Aufgaben, Schul-/Dienstzeiten und optionalen Haustieraufgaben. Druckfreundliches Layout für den Kühlschrank, PDF über den Browser-Druckdialog.

## v1.19.0 – Familien-Wochenübersicht zum Drucken

Im Eltern-Wochenplan unter **Woche → 🖨️ Druckansicht** erscheint eine individuelle Vorschau für Montag bis Sonntag. Die ausgewählte Woche kann gewechselt und aktualisiert werden. Eltern wählen einzelne Familienmitglieder und die Bereiche Termine, Aufgaben, Schule/Kita, Dienstplan, Geburtstage und optional Haustieraufgaben. Allgemeine nicht zugeordnete Einträge und erledigte Aufgaben sind separat ein- und ausblendbar. Externe Home-Assistant-Kalender werden nur auf ausdrückliche Auswahl geladen; bei einem Abruffehler wird ein Hinweis in Vorschau und Druckfenster eingeblendet. Die Auswahl gilt für die geöffnete Druckansicht; es werden keine neuen gemeinsamen Einstellungen gespeichert.

Die Vorschau nutzt eine neue berechtigungsgeschützte Wochenabfrage mit einem begrenzten Zeitraum. Private Nachrichten, Dokumentenmappe, Guthaben, Fotos und Aufgabenbeschreibungen werden nicht geladen oder gedruckt. Kinder und gemeinsame Tablet-Konten haben keinen Zugriff auf die Familien-Druckansicht. Die Schultabelle berücksichtigt hinterlegte Ferien/Abwesenheiten, der Dienstplan die datumsbezogenen Ausnahmen. Abwesenheitsnotizen werden nicht gedruckt. Wiederkehrende Familienaufgaben werden nur mit tatsächlich angelegter Fälligkeit angezeigt, weil die bisherigen Wiederholungen erst nach Abschluss die nächste Aufgabe erzeugen. Haustieraufgaben werden für die ausgewählte Woche anhand ihres täglichen bzw. wöchentlichen Plans berechnet; einmalige Haustiertermine erscheinen an ihrem ursprünglichen Fälligkeitstag. Die Druckansicht ist rein lesend; die Papier-Kästchen verändern keine Aufgaben im Family Hub.

**Drucken:** Wochenraster (A4 quer) oder Tagesliste (A4 hoch) auswählen, Druckfenster öffnen und dort „Drucken / Als PDF speichern“ wählen. Es werden nur die ausgewählten Planungsdaten ausgegeben, nicht die Home-Assistant-Navigation. Der Browser erzeugt die PDF lokal. Bei vielen Einträgen kann der Ausdruck mehrseitig werden; dafür empfiehlt sich die Tagesliste. Falls der Browser Pop-ups blockiert, für den eigenen Home Assistant erlauben. Die PDF-Funktion hängt vom Druckdialog des jeweiligen Browsers ab. Der Familienplan ist ein Snapshot, keine automatisch aktualisierte Datei. Ausgedruckte oder exportierte Daten bitte entsprechend vertraulich behandeln.

### Geplant: v1.20.0 – Familien-Aufgaben-Vorlagen
Wiederverwendbare Vorlagen für Haushalt, Schulstart, Wochenendaufgaben und persönliche Routinen; Datum und zuständige Personen vor Übernahme wählen.

## v1.20.0 – Aufgaben-Vorlagen

Unter **Aufgaben → Aufgaben-Vorlagen → Vorlagen einrichten** erscheint die optionale Vorlagenverwaltung für Administratoren und freigegebene Elternkonten. Kinder und gemeinsame Tablet-Konten können keine Vorlagen verwalten; die übernommenen normalen Aufgaben erscheinen wie gewohnt bei den zuständigen Kindern. Das Modul ist standardmäßig deaktiviert und kann jederzeit aktiviert bzw. deaktiviert werden.

Vier vorgefertigte Aufgabenpakete (Wochenputz, Schulstart, Ferienvorbereitung, Familienfeier) können direkt übernommen oder als eigene Vorlage kopiert und abgeändert werden. Eigene Vorlagen lassen sich erstellen, umbenennen, sortieren, bearbeiten und löschen. Eine Vorlage enthält bis zu 40 Aufgaben mit Titel, Beschreibung, Tagesversatz ab Startdatum (0–365), Priorität, Sternen (0–100) und optionalem Wiederholungsrhythmus. Die eingebauten Vorlagen sind schreibgeschützt; Kopien sind frei bearbeitbar. Die eingebauten Aufgaben vergeben zunächst 0 Sterne.

Beim Übernehmen zunächst ein Startdatum wählen und bei einer Änderung auf alle Aufgaben anwenden. Einzelne Aufgaben können abgewählt und ihre Fälligkeit, Sterne und Zuständigkeit individuell geändert werden. Eine Person kann auf alle Aufgaben angewendet werden; mehrere Personen sind pro Aufgabe auswählbar. Ohne zugeordnete Person bleiben die Aufgaben allgemeine, von Eltern verwaltete Aufgaben. Vor dem Anlegen werden alle ausgewählten Zeilen serverseitig geprüft. Die Aufgaben entstehen als normales Paket, ohne zusätzliche Haushalts- oder Lernmanager-Kennzeichnung. Sterne werden wie bisher erst beim Erledigen vergeben. Wiederholungen nutzen das vorhandene Aufgabenverhalten (der nächste Termin entsteht nach Abschluss).

Ein identischer erneuter Sendeversuch mit derselben Vorgangskennung erstellt das Paket nicht erneut (die letzten 1000 Übernahmen werden für Wiederholversuche gespeichert). Bei absichtlicher erneuter Übernahme entsteht ein neues Paket. Nach einem Verbindungsabbruch und anschließendem Seitenneuladen bitte zuerst prüfen, ob die Aufgaben bereits angelegt wurden. Vorlagenänderungen, Löschen einer Vorlage und Deaktivieren des Moduls beeinflussen bereits angelegte Aufgaben nicht. Es können bis zu 100 eigene Vorlagen gespeichert werden. Die Vorlagen bleiben lokal gespeichert und sind in der vollständigen HA-Sicherung enthalten.

### Geplant: v1.21.0 – Familien-Wochenrückblick
Ein optionaler Wochenrückblick mit erledigten Aufgaben, Routinen, gesammelten Sternen, persönlichen Fortschritten und gemeinsamen Familienzielen; ohne Kinder-Rangliste.

## v1.21.0 – Familien-Wochenrückblick

Auf der **Startseite → Wochenrückblick einrichten** oder unter **Familie → Wochenrückblick** kann der optionale Rückblick aktiviert werden. In den Rückblick-Einstellungen können Eltern die persönliche Kinderansicht sowie das gemeinsame Familienziel getrennt ein- und ausblenden. Kinder finden den Rückblick bei ihren Erfolgen und auf der Startseite, sofern freigegeben. Sie sehen nur die eigenen persönlichen Zahlen; die bestehende gemeinsame Familien-Challenge zeigt auf Wunsch ausschließlich den gemeinsamen Fortschritt (keine fremden Einzelwerte). Auf einem gemeinsamen Tablet gilt die vorhandene persönliche Profilauswahl für die Statistik. Eltern sehen die Familienmitglieder in der vorhandenen Profilreihenfolge, ohne Rangliste.

Die Ansicht zählt dokumentierte Aufgabenabschlüsse pro zuständiger Person, abgehakte Routine-Schritte und tatsächlich verdiente Sterne (positive Einträge der Art "earned"). Einlösungen, Sparzielbuchungen und Euro-Taschengeld werden nicht als verdiente Sterne gezählt. Pro Person sind die aktuelle Woche und bis zu acht vorherige Kalenderwochen auswählbar. Bei der laufenden Woche werden die gleichen Kalendertage der Vorwoche zum Vergleich verwendet; der heutige Tag ist noch nicht abgeschlossen. Zeitstempel werden in der konfigurierten HA-Zeitzone ausgewertet. Das Tagesdiagramm zeigt Aufgabenabschlüsse und Routine-Schritte, zukünftige Tage bleiben leer. Highlights (Aufgaben geschafft, Routinen gemeistert, Sterne gesammelt und Aktivität an mindestens drei Tagen) werden aus den gespeicherten Werten berechnet, sind keine dauerhaften Abzeichen und vergeben keine zusätzlichen Sterne.

Das gemeinsame Ziel kommt aus der bestehenden Familien-Challenge: Einstellungen und Belohnung bleiben dort verwaltet. Nur die laufende Woche zeigt das aktuelle Ziel, da historische Ziele nicht gespeichert werden. Kein neues oder doppeltes Belohnungssystem. Der Rückblick verwendet die bereits vorhandenen Aufzeichnungen: Routine-Checks werden nach 90 Tagen bereinigt, Aufgabenabschlüsse nach 180 Tagen. Löschungen und rückgängig gemachte Erledigungen können historische Zahlen verändern. Es werden keine früheren Abschlüsse geschätzt und keine Prozentwerte aus unbekannten Soll-Daten berechnet. Allgemeine Aufgaben ohne Person werden mangels persönlicher Historie nicht gezählt. Fehlende Aufzeichnungen bedeuten nicht zwingend fehlende Aktivitäten. Der Rückblick ist lesend; bei Deaktivierung bleiben die bisherigen Daten erhalten.

### Geplant: v1.22.0 – Familien-Notizzettel und Checklisten-Vorlagen
Kleine wiederverwendbare Checklisten für Ausflüge, Schultasche, Einkäufe und Familienaktionen, mit einfacher Übernahme in die vorhandenen Listen und persönlicher Freigabe.

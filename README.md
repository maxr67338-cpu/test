# NEON LIVE — Roblox Concert Website

Eine responsive Konzert-Landingpage mit Security-Bewerbungsformular und privatem Admin-Dashboard.

## Dateien
- `index.html` — Website und Bewerbungsformular
- `styles.css` — Design, Animationen und responsive Layouts
- `app.js` — Supabase-Anbindung und Admin-Funktionen
- `supabase.sql` — Tabellen und Row-Level-Security-Regeln

## Wichtig: Datenbank einmalig einrichten

GitHub Pages kann keine Bewerbungen dauerhaft speichern. Dieses Projekt nutzt deshalb Supabase als Datenbank und sichere Anmeldung.

1. Erstelle ein Projekt bei [Supabase](https://supabase.com/).
2. Öffne im Supabase-Projekt **SQL Editor** und führe den gesamten Inhalt von `supabase.sql` aus.
3. Öffne **Project Settings → API** und kopiere die Project URL und den `anon`/`publishable` Key.
4. Trage beide Werte oben in `app.js` bei `SUPABASE_URL` und `SUPABASE_ANON_KEY` ein.
   - Nur den öffentlichen anon/publishable Key verwenden.
   - NIEMALS den `service_role` Key in diese Website eintragen oder veröffentlichen.
5. Öffne **Authentication → Providers** und stelle sicher, dass E-Mail/Passwort-Anmeldung aktiviert ist.
6. Erstelle unter **Authentication → Users** deinen Admin-Benutzer mit deiner eigenen E-Mail und einem starken, einzigartigen Passwort.
7. Kopiere die UUID dieses Benutzers. Führe im SQL Editor diese Zeile aus (UUID ersetzen):
   `insert into public.event_admins (user_id) values ('DEINE-AUTH-USER-UUID');`
8. Teste eine Bewerbung in einem privaten Browserfenster. Melde dich anschließend unter `deine-domain/#/dev` als Admin an.

## GitHub Pages veröffentlichen

1. Erstelle ein GitHub-Repository.
2. Lade alle vier Projektdateien in das Hauptverzeichnis hoch.
3. Öffne **Settings → Pages**.
4. Wähle **Deploy from a branch**, Branch `main`, Ordner `/ (root)`.
5. Speichern und warten, bis GitHub Pages die Seite veröffentlicht hat.

Der Admin-Link ist `https://DEIN-NAME.github.io/DEIN-REPO/#/dev`.

## Was passiert bei einer Bewerbung?
- Besucher senden Roblox-Namen und optional Discord-Namen/Motivation.
- Die Bewerbung wird in Supabase gespeichert.
- Besucher können keine Bewerbungen oder Status anderer Personen auslesen.
- Nur die in `event_admins` freigeschalteten Admin-Konten können Bewerbungen sehen und den Status ändern.
- Nach der Entscheidung musst du der Person selbst eine DM senden. Diese Website verschickt keine Roblox-DMs automatisch.

## Sicherheitshinweise
- Das gewünschte gemeinsame Passwort `max123` wird absichtlich nicht in den Website-Code eingebaut. Ein Passwort im Frontend wäre für jeden Besucher auslesbar. Verwende stattdessen das geschützte Supabase-Login mit einem starken Passwort.
- Der Admin-Link `#/dev` ist nicht geheim. Der Zugriff wird durch Supabase Auth und Datenbankregeln geschützt.
- Aktiviere in Supabase zusätzlich E-Mail-Verifizierung und sinnvolle Missbrauchsschutz-/Rate-Limit-Einstellungen, bevor du die Seite öffentlich teilst.

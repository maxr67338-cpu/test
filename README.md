# NEON LIVE — Roblox Concert (Firebase Edition)

Diese Version verwendet Firebase Authentication + Cloud Firestore. Supabase wird nicht mehr benötigt.

## A. Firebase-Projekt erstellen

1. Öffne https://console.firebase.google.com/ und erstelle ein Projekt.
2. Klicke in der Projektübersicht auf das Web-Symbol `</>` (Web-App hinzufügen).
3. Gib einen App-Namen ein, z. B. `NEON LIVE`, und registriere die App.
4. Firebase zeigt dir ein `firebaseConfig`-Objekt. Kopiere die Werte in `app.js` in das gleichnamige Objekt.
5. Öffne **Build → Authentication → Get started → Sign-in method** und aktiviere **Email/Password**.
6. Unter **Authentication → Users** kannst du mit **Add user** dein Admin-Konto erstellen. Verwende deine eigene E-Mail und ein starkes, einzigartiges Passwort.
7. Öffne **Build → Firestore Database → Create database**. Wähle zunächst den Produktionsmodus und eine passende Region.
8. Öffne in Firestore den Tab **Rules**. Kopiere den Inhalt aus `firestore.rules` hinein. Ersetze `DEINE_ADMIN_UID` durch die UID deines Admin-Kontos aus Authentication → Users. Veröffentliche die Regeln.
9. Trage dieselbe UID in `app.js` bei `ADMIN_UID` ein.
10. Speichere `app.js`.

## B. GitHub Pages veröffentlichen

1. Lade `index.html`, `styles.css`, `app.js` und `firestore.rules` in dein GitHub-Repository hoch.
2. Öffne **Settings → Pages**.
3. Wähle **Deploy from a branch**, Branch `main`, Ordner `/ (root)`, dann Save.
4. Deine Admin-Seite ist unter `https://DEIN-NAME.github.io/DEIN-REPO/#/dev` erreichbar.

## C. Testen

1. Öffne die öffentliche Website in einem privaten Browserfenster.
2. Sende eine Testbewerbung mit einem Roblox-Namen.
3. Öffne `#/dev`, melde dich mit der Admin-E-Mail und dem Admin-Passwort an.
4. Die Bewerbung sollte in der Liste erscheinen. Teste Annehmen/Ablehnen.
5. Öffne die Website in einem zweiten privaten Fenster: Dort dürfen keine Bewerbungen oder Status zu sehen sein.

## Sicherheit

- Das Admin-Passwort steht NICHT in `app.js` und darf nicht in GitHub hochgeladen werden.
- `firebaseConfig` und die Admin-UID sind keine Passwörter. Die eigentliche Zugriffskontrolle übernehmen die Firestore Security Rules.
- Die Regeln erlauben Besuchern nur das Erstellen einer neuen Bewerbung. Lesen, Ändern und Löschen ist nur für die festgelegte Admin-UID möglich.
- Niemals private Server-Schlüssel oder Service-Account-Schlüssel in die Website schreiben.
- Nach einer Entscheidung musst du der Person selbst eine DM senden; automatischer DM-Versand ist in dieser statischen Website nicht enthalten.
- Firebase kann je nach Nutzung/Region Kosten verursachen. Prüfe vor öffentlicher Nutzung die aktuellen Limits und Abrechnungseinstellungen in der Firebase Console.

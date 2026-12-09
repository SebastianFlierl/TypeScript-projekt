# Smartphone Manager – Web-UI

Voraussetzung: Deno (Version 2 empfohlen). Keine zusätzlichen Pakete nötig.

1. Den Ordner SmartphoneTypeScript in VS Code öffnen.
2. Terminal in diesem Ordner öffnen.
3. `deno task start` ausführen.
4. Im Browser `http://127.0.0.1:8000` öffnen.
5. Mit Strg+C im Terminal beenden. Der Stand ist bereits gespeichert.

Alternativ: `deno run --allow-net --allow-read --allow-write server.ts`

## Dateien
- `main.ts`: unverändertes bisheriges Konsolen-Testprogramm.
- `Akku/akku.ts`, `App/app.ts`, `Smartphone/smartphone.ts`: bisherige Klassen; Smartphone hat zusätzliche Getter.
- `server.ts`: Webserver, API, Laden und Speichern des Zustands.
- `index.html`: Oberfläche (HTML, CSS und JavaScript).
- `deno.json`: Startbefehl.
- `stand.json`: entsteht beim ersten Start und wird nach jeder Änderung aktualisiert.

## CRUD
- Create: App installieren (POST /api/apps)
- Read: Stand und App-Liste laden (GET /api/stand); Suche in der Oberfläche wie bisher nach Namensanfang
- Update: Version ändern (PATCH /api/apps)
- Delete: App deinstallieren (DELETE /api/apps)

Zusätzlich: Apps starten/stoppen, Nutzung simulieren und Akku ersetzen.
Beim ersten Start werden die sieben Apps aus dem alten main.ts installiert, ohne die zufälligen Testaktionen auszuführen. Beim Neustart werden die gespeicherten Werte und laufenden Apps wiederhergestellt. Zum Zurücksetzen kann bei gestopptem Server stand.json gelöscht werden.

## Pocket OS – Handy-Oberfläche
Die Weboberfläche sieht wie ein Smartphone aus. Jede Funktion hat eine eigene System-App:
- Installieren, Suchen, Meine Apps, Updates und Löschen: CRUD-Funktionen.
- Starten, Stoppen und Nutzung: simulierte App-Nutzung.
- Akku: Ladestand und Akkutausch. Info: Geräteinformationen.
Über den unteren Home-Balken oder die Zurück-Taste gelangt man zum Startbildschirm. Die Uhr zeigt die lokale Zeit des Browsers, der Akku den simulierten Ladestand. Die installierten Apps (z. B. YouTube) sind simulierte Datenobjekte, keine echten Dienste.
## App-Logos (Pocket OS v3)
- Vorinstallierte Apps haben vereinfachte, lokal eingebettete Logos. Kein Internetzugriff notwendig.
- Beim Installieren kann ein eigenes Logo (PNG, JPG, WebP, GIF; max. 10 MB) ausgewählt werden. Die Vorschau zeigt den mittigen quadratischen Bildausschnitt. GIFs werden als statisches Bild gespeichert.
- Das Bild wird auf 128 x 128 Pixel verkleinert und als PNG-Data-URL im optionalen Feld `logo` des App-Objekts in stand.json gespeichert.
- Ohne eigenes Logo erscheint das passende Standard-Logo oder ein Buchstabe. Logos werden auf dem Startbildschirm und in allen App-Listen angezeigt.
- Tippt man auf eine installierte App, kann man ihre Daten sehen und die simulierte App starten oder stoppen.
- Vorhandene stand.json aus den älteren Versionen ist weiterhin kompatibel. Fehlende Logo-Felder werden als null interpretiert. Beim Update Server stoppen und die bisherige stand.json behalten; nicht löschen.


import { Smartphone } from "./Smartphone/smartphone.ts";
import { Akku } from "./Akku/akku.ts";
import { App } from "./App/app.ts";

// Pfade relativ zu server.ts, nicht zum aktuellen Terminal-Ordner.
const datei = new URL("./stand.json", import.meta.url);
const html = new URL("./index.html", import.meta.url);

// Lokale PNG-Logos. Dateinamen werden ohne Beachtung der Groß-/Kleinschreibung verglichen.
const logoOrdner = new URL("./apps/", import.meta.url);
const vorinstallierteApps = new Set([
  "youtube", "spotify", "whatsapp", "tiktok", "instagram", "chatgpt", "snapchat",
]);

function lokalesLogo(pfad: string): Response {
  const name = pfad.slice("/apps/".length).toLowerCase();
  if (!name.endsWith(".png") || !vorinstallierteApps.has(name.slice(0, -4))) {
    return new Response("Logo nicht gefunden", { status: 404 });
  }
  try {
    for (const datei of Deno.readDirSync(logoOrdner)) {
      if (datei.isFile && datei.name.toLowerCase() === name) {
        return new Response(Deno.readFileSync(new URL(encodeURIComponent(datei.name), logoOrdner)), {
          headers: { "content-type": "image/png", "cache-control": "no-cache" },
        });
      }
    }
  } catch (e) {
    if (!(e instanceof Deno.errors.NotFound)) throw e;
  }
  return new Response("Logo nicht gefunden", { status: 404 });
}

function startzustand(): Smartphone {
  const handy = new Smartphone("Samsung S24", 256, 6.2, new Akku(5000, 100, 50));
  handy.installiereApp(new App("YouTube", "1.0", 400));
  handy.installiereApp(new App("Spotify", "2.0", 150));
  handy.installiereApp(new App("WhatsApp", "3.0", 50));
  handy.installiereApp(new App("Tiktok", "4", 100));
  handy.installiereApp(new App("Instagram", "7", 70));
  handy.installiereApp(new App("ChatGPT", "7", 200));
  handy.installiereApp(new App("Snapchat", "6", 60));
  return handy;
}

// Nur Daten speichern, nicht die Methoden der Klassen.
function zustand(handy: Smartphone) {
  return {
    modell: handy.modell,
    speicher: handy.speicher,
    displaygroesse: handy.displaygroesse,
    akku: {
      kapazitaet: handy.akku.kapazitaet,
      ladestand: handy.akku.ladestand,
      ladezyklen: handy.akku.ladezyklen,
    },
    apps: handy.apps.map(app => ({
      name: app.name, version: app.version, verbrauch: app.verbrauch,
      laeuft: app.laeuft, logo: app.logo,
    })),
  };
}
type Stand = ReturnType<typeof zustand>;

// Beim Laden echte Objekte erzeugen, damit ihre Methoden wieder verfügbar sind.
function wiederherstellen(daten: Stand): Smartphone {
  const handy = new Smartphone(daten.modell, daten.speicher, daten.displaygroesse,
    new Akku(daten.akku.kapazitaet, daten.akku.ladestand, daten.akku.ladezyklen));
  for (const eintrag of daten.apps) {
    const app = new App(eintrag.name, eintrag.version, eintrag.verbrauch, eintrag.logo ?? null);
    if (eintrag.laeuft) app.starten();
    handy.installiereApp(app);
  }
  return handy;
}

function speichern(handy: Smartphone) {
  Deno.writeTextFileSync(datei, JSON.stringify(zustand(handy), null, 2));
}

function laden(): Smartphone {
  try {
    return wiederherstellen(JSON.parse(Deno.readTextFileSync(datei)));
  } catch (fehler) {
    // Nur beim ersten Start (Datei fehlt) den Startzustand anlegen.
    // Eine beschädigte Datei wird nicht stillschweigend überschrieben.
    if (!(fehler instanceof Deno.errors.NotFound)) throw fehler;
    const handy = startzustand();
    speichern(handy);
    return handy;
  }
}

let smartphone = laden();

function antwort(daten: unknown, status = 200) {
  return Response.json(daten, { status });
}
function fehler(text: string, status = 400) {
  return antwort({ fehler: text }, status);
}
function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
// Version als String beibehalten, damit z. B. 1.2.3 oder 1.0 erhalten bleiben.
function istVersion(version: string): boolean {
  return /^[0-9]+([.][0-9]+)*$/.test(version);
}
function istZahl(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

Deno.serve({ hostname: "127.0.0.1", port: 8000 }, async (request) => {
  const pfad = new URL(request.url).pathname;
  const methode = request.method;
  if (pfad === "/" && methode === "GET") {
    return new Response(Deno.readTextFileSync(html), {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
  // PNG-Dateien an den Browser ausliefern.
  if (methode === "GET" && pfad.startsWith("/apps/")) {
    return lokalesLogo(pfad);
  }
  // READ: gesamten Stand an die UI schicken.
  if (pfad === "/api/stand" && methode === "GET") {
    return antwort(zustand(smartphone));
  }
  if (![
    "POST /api/apps", "PATCH /api/apps", "DELETE /api/apps",
    "POST /api/starten", "POST /api/stoppen", "POST /api/benutzen", "POST /api/akku",
  ].includes(`${methode} ${pfad}`)) return fehler("Unbekannte Aktion", 404);

  let daten: Record<string, unknown>;
  try {
    daten = await request.json();
    if (!daten || typeof daten !== "object" || Array.isArray(daten)) throw Error();
  } catch {
    return fehler("Ungültige JSON-Daten");
  }
  const name = text(daten.name);
  const app = smartphone.apps.find(a => a.name === name);
  // Kopie bearbeiten: Wenn das Speichern fehlschlägt, bleibt der alte Zustand erhalten.
  const neu = wiederherstellen(zustand(smartphone));

  if (pfad === "/api/apps" && methode === "POST") {
    // CREATE
    const version = text(daten.version);
    if (!name || !istZahl(daten.verbrauch)) return fehler("Name und Verbrauch prüfen.");
    if (!istVersion(version)) return fehler("Version: Nur Zahlen und Punkte erlaubt, z. B. 1.0 oder 2.4.1.");
    if (app) return fehler("App ist bereits installiert.", 409);
    // Eigene Logos werden als verkleinerte PNG-Bilder in JSON gespeichert.
    const logo = daten.logo ?? null;
    if (logo !== null && (typeof logo !== "string" || logo.length > 200_000 ||
      !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(logo))) {
      return fehler("Ungültiges App-Logo.");
    }
    neu.installiereApp(new App(name, version, daten.verbrauch, logo));
  } else if (pfad === "/api/apps" && methode === "PATCH") {
    // UPDATE
    if (!app) return fehler("App nicht gefunden.", 404);
    const version = text(daten.version);
    if (!istVersion(version)) return fehler("Version: Nur Zahlen und Punkte erlaubt, z. B. 1.0 oder 2.4.1.");
    neu.updateApp(name, version);
  } else if (pfad === "/api/apps" && methode === "DELETE") {
    // DELETE
    if (!app) return fehler("App nicht gefunden.", 404);
    neu.deinstalliereApp(name);
  } else if (pfad === "/api/starten" || pfad === "/api/stoppen") {
    if (!app) return fehler("App nicht gefunden.", 404);
    if (pfad === "/api/starten") neu.starteApp(name);
    else neu.stoppeApp(name);
  } else if (pfad === "/api/benutzen") {
    if (!istZahl(daten.stunden) || daten.stunden <= 0) return fehler("Stunden müssen größer als 0 sein.");
    neu.benutzen(daten.stunden);
  } else if (pfad === "/api/akku") {
    if (!istZahl(daten.kapazitaet) || daten.kapazitaet <= 0) return fehler("Kapazität muss größer als 0 sein.");
    neu.ersetzeAkku(new Akku(daten.kapazitaet, 100, 0));
  }
  try {
    speichern(neu); // Nach jeder erfolgreichen Änderung automatisch speichern.
    smartphone = neu;
    return antwort(zustand(smartphone));
  } catch (e) {
    console.error(e);
    return fehler("Speichern fehlgeschlagen.", 500);
  }
});

# Kalender Task Planner (Vue + Tailwind)

Eine kleine Vue.js- und Tailwind-App, um priorisierte Tasks automatisch in den Google Kalender einzuplanen. Nach der Verbindung mit dem Kalender werden freie Slots (9–18 Uhr, nächste 7 Tage) gesucht und Tasks nach Priorität eingetragen.

## Einrichtung

1. Abhängigkeiten installieren

```bash
npm install
```

2. Google-API-Zugangsdaten in einer `.env` (oder `.env.local`) ergänzen:

```
VITE_GOOGLE_CLIENT_ID=...apps.googleusercontent.com
VITE_GOOGLE_API_KEY=...
```

3. Entwicklung starten

```bash
npm run dev
```

Danach unter `http://localhost:5173` öffnen und auf „Mit Google verbinden“ klicken, um OAuth zu starten.

## Funktionsumfang

- Erfassen von Tasks mit Dauer, Priorität und optionalem Fälligkeitsdatum.
- Verbindung mit Google Calendar über die Google Identity Services (OAuth 2.0).
- Abrufen bestehender Events und Ermitteln freier Zeitfenster pro Tag.
- Automatisches Eintragen von Tasks in freie Slots (höchste Priorität zuerst).
- Log-Panel mit den zuletzt ausgeführten Aktionen und geplanten Terminen.

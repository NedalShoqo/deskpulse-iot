# DeskPulse Dashboard

Run with Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the local URL shown in your terminal to see the interactive landing page. Select **Open dashboard** to reach `dashboard.html`. The dashboard starts with labeled sample data. Use Demo controls to change the sensor readings, simulate reaching the break limit, and stand up to add a completed session.

## Connect your incoming data

Edit **only `src/dashboardData.js`**.

1. Set `demoMode: false`.
2. Set `endpoint` to the URL your browser should read. Use your backend endpoint or a public ThingSpeak feed with browser access enabled. Store private ThingSpeak keys in your backend.
3. In `mapDashboardData(incoming)`, edit the right side of each field to match your payload. Keep the dashboard's field names on the left. Convert source strings into numbers or booleans explicitly. For a ThingSpeak feeds response, choose the latest valid entry from `incoming.feeds` and map its `fieldN` names according to your channel configuration.

Example JSON snapshot for the default mapping:

```json
{
  "sampledAt": "2026-12-03T08:30:00Z",
  "seated": true,
  "sittingSeconds": 1458,
  "breakLimitMinutes": 45,
  "reminderActive": false,
  "movementDetected": true,
  "typingVibrations": 3,
  "temperatureC": 23.6,
  "lightLux": 425,
  "sessions": [
    {
      "startedAt": "2026-12-03T07:00:00Z",
      "endedAt": "2026-12-03T07:45:00Z",
      "reminderTriggered": true
    }
  ]
}
```

Use the actual measurement time with a timezone for `sampledAt`. Use `null` for unavailable values. To display the physical LED state, supply `reminderActive`. The dashboard shows the sitting limit independently of the reported LED state. Live seated time counts forward from the supplied measurement and stops advancing at the stale threshold. An API-provided `sessions` array is authoritative, including an empty array. If the API omits it, the dashboard estimates completed sessions from seated-to-standing transitions it observes while open. Those estimates reset on reload, and gaps longer than the stale threshold cannot close a session. The browser keeps up to 12 distinct live snapshots for the sensor charts. The demo session log also resets on reload.

A live fetch times out after eight seconds and retries on the configured poll interval. Duplicate measurement timestamps update the latest point, and older snapshots cannot replace a newer one. The dashboard marks old readings as stale and keeps the last available snapshot during a connection issue.

## Production build

```sh
npm run build
npm run preview
```

Serve `dist/` from a static host. A relative API URL such as `/api/desk/latest` needs to be served by your host or backend. A different origin must allow the dashboard origin through CORS.

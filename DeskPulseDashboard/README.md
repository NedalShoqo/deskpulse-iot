# DeskPulse Dashboard

Run with Node.js 22.12 or newer.

From the `DeskPulseDashboard` folder, install the dependencies:

```sh
npm ci
```

## Connect your incoming data

The dashboard is already configured to read live data from ThingSpeak. In the same folder as `package.json`, create a file named `.env.local` and add:

```env
VITE_THINGSPEAK_CHANNEL_ID=your_channel_id
VITE_THINGSPEAK_READ_KEY=your_read_api_key
```

Replace the placeholders in `.env.local` with your channel ID and Read API Key. Keep `.env.local` out of GitHub. Use only the Read API Key in the dashboard.

Start the development server:

```sh
npm run dev
```

Open the local URL shown in your terminal to see the interactive landing page. Select **Open dashboard** to reach `dashboard.html`. The dashboard starts in live mode and reads the latest entry from the configured ThingSpeak channel.

To use labeled sample data, set `demoMode: true` in `src/dashboardData.js`. In demo mode, use Demo controls to change the sensor readings, simulate reaching the break limit, and stand up to add a completed session.

### Example dashboard snapshot

This example shows the data format used inside the dashboard, including optional fields. The live ThingSpeak mapping is defined in `src/dashboardData.js`.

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

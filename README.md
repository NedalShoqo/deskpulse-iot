<h1 align="center"><img src="./docs/images/cover.png" alt="DeskPulse | A smart desk for study and work" width="100%"></h1>

<p align="center">
  <a href="https://wokwi.com/projects/482501020587270145"><strong>Open Wokwi</strong></a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#system-architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#failure-detection">Node-RED</a> &nbsp;·&nbsp;
  <a href="#test-results">Test results</a> &nbsp;·&nbsp;
  <a href="#team">Team</a>
</p>

When you stop typing to read, a motion sensor can mistake a quiet session for an empty chair. **DeskPulse uses the weight on the seat to time the session**, so the clock keeps running even when you sit still.

An ESP32 tracks chair movement, typing activity, temperature and light. LEDs flag changes in the room, and three reminder lights and a buzzer prompt you to take a break. The web dashboard shows the session, while Node-RED checks whether the readings are valid and up to date.

## Quick start

**Try the web dashboard with sample data.** You’ll need Git, Node.js 22.12 or newer and npm. The demo runs locally without a ThingSpeak account.

```sh
git clone https://github.com/NedalShoqo/deskpulse-iot.git
cd deskpulse-iot/DeskPulseDashboard
npm ci
```

In [src/dashboardData.js](./DeskPulseDashboard/src/dashboardData.js), set `demoMode` to `true` in your local copy. Run `npm run dev`, open the URL printed in the terminal and select **Open dashboard**. Choose **Demo controls → Simulate break due → Done**. Once the reminder appears, select **Simulate standing**. The timer pauses and the new row in **Recent sessions** reads **Reminded**.

[![DeskPulse web dashboard showing a 24-minute seated session, four sensor trends and recent sessions](./docs/images/web-dashboard.png)](./docs/images/web-dashboard.png)

*React dashboard in sample mode. The 45-minute limit belongs to this example session. The Wokwi demo uses a shorter timer so the class can see the reminder in action.*

[Dashboard setup](./DeskPulseDashboard/README.md) · [Connect live data](#live-setup) · [Explore the desk concept](./DeskPulse-Preview.png)

## System architecture

![Five Wokwi inputs feed the ESP32. The controller drives local alerts and sends six fields to ThingSpeak. React and Node-RED read the channel independently.](./docs/images/architecture.svg)

The ESP32 keeps timing the session and driving the alerts during Wi-Fi interruptions. When connected, the ESP32 waits at least **20 seconds between upload attempts**. Both applications read the latest ThingSpeak entry about every **10 seconds**. A repeated poll can therefore return the same reading.

| Input | Wokwi component | How the ESP32 interprets it |
| --- | --- | --- |
| Sitting | Load cell and HX711 | A load above 20 kg starts the timer. At 20 kg or below, the session ends. |
| Movement | HC-SR04 ultrasonic sensor | A change of at least 5 cm counts as movement. The event stays recorded until an upload succeeds. |
| Typing | Slide potentiometer | In each 10-second window, 0–1 pulses mean Idle, 2–5 mean Low and 6 or more mean High. |
| Temperature | NTC thermistor | The temperature LED turns on at or below 18 °C and at or above 32 °C. |
| Light | LDR module | The lighting LED turns on below 300 lux or above 500 lux. |

**Try a quiet session.** In your [configured Wokwi copy](#live-setup), set the load to 30 kg and leave the other inputs still. In the demo, three reminder LEDs and a buzzer activate after three seconds. Reduce the load to 0 kg to end the session and read its duration in the Serial Monitor. Sustained typing or movement can independently trigger the same reminder.

<details>
<summary><strong>Wiring and sensor tests</strong></summary>

The pin assignments below apply to the [integrated circuit](./Connected%20Components%20%28Full%20Project%29/diagram.json). The individual prototypes use their own wiring.

| Component | ESP32 GPIO | Test or reference |
| --- | --- | --- |
| HX711 | 26 data, 18 clock | [Seat timer](./Sitting%20Duration%20and%20Break%20Reminder/Sitting%20Duration/README.md) |
| HC-SR04 | 25 trigger, 27 echo | [Movement test](./Detect%20movement%20near%20the%20chair/README.md) |
| Slide potentiometer | 34 signal | [Typing test](./Detect%20typing%20activity%20with%20a%20vibration%20sensor/README.md) |
| NTC and LDR | 32 temperature, 35 light | [Room conditions](./Measure%20room%20temperature%20and%20lighting/README.md) |
| Temperature and light LEDs | 16 temperature, 0 light | [Firmware](./Connected%20Components%20%28Full%20Project%29/sketch.ino) |
| Break reminder | 17 LEDs, 23 buzzer | [Wokwi simulation](https://wokwi.com/projects/482501020587270145) |

The slider simulates a piezo sensor under the keyboard. Move it down to a raw value of 200 or less, then up to 1,000 or more to count one pulse. Repeat within ten seconds. A single bump stays in the Idle category. The system records activity without collecting keystrokes.

</details>

## Failure detection

A hot room and a silent device need different responses. A valid temperature of 32 °C produces a **warning** and monitoring continues. If the latest entry reaches **120 seconds** of age, Node-RED records **FAILURE · STALE** and labels the displayed readings as the last valid values.

[![Live Node-RED monitor showing Updates stopped, the last valid sensor readings and a recovery event](./docs/images/node-red-live.webp)](./docs/images/node-red-live.webp)

*Live monitor during an interruption. The event log also shows an earlier recovery. The screenshot uses local time and includes readings collected after the CSV export.*

The first fresh, valid entry triggers **RECOVERED**. The next successful check returns the monitor to **ONLINE**. The web dashboard flags old data earlier, at **45 seconds**, and stops advancing its estimated sitting time.

<details>
<summary><strong>View the Node-RED flow and reproduce a failure without hardware</strong></summary>

![Node-RED flow with ThingSpeak and local test inputs, field validation, status routing and local dashboard endpoints](./docs/images/node-red-flow.png)

1. With Node-RED installed, run `node-red` with `DP_CHANNEL_ID` unset. The monitor opens in **DEMO** mode.
2. Open the [local editor](http://127.0.0.1:1880), import [flows.json](./Node-RED/flows.json) once and select **Deploy**.
3. Open the [local monitor](http://127.0.0.1:1880/deskpulse) on the same computer. Select **Healthy → Hot + bright → No update → Healthy**.
4. Look for **All clear → Desk needs attention → Updates stopped → Data restored**. The **No update** control supplies an old timestamp, so the test runs without a two-minute wait.

The flow also handles missing values, invalid timestamps, access errors and failed requests. Use **Readings CSV** and **Export log** before restarting Node-RED to keep a copy of the session.

</details>

## Test results

The team exported [46 readings](./Node-RED/evidence/DeskPulse-LIVE-readings.csv) and [59 events](./Node-RED/evidence/DeskPulse-LIVE-events.csv) on 22 December 2026. The table uses UTC and refers to ThingSpeak entry IDs.

| Test | Expected response | Observed result |
| --- | --- | --- |
| Lighting | Warn outside 300–500 lux | Entry 104 at 87.1 lux triggered **Dim light**. Entry 106 at 871.8 lux triggered **Bright light**. |
| Temperature | Warn at the cold and hot limits, then clear | Entries 117–119 measured 80 °C, −3 °C and 26.4 °C. The log shows **Hot room**, **Cold room**, then **Cleared**. |
| Sitting | A seated reading above the demo limit triggers a reminder | Entry 120 reported 20 seconds seated and **Break due**. Entry 121 returned to zero and the alert cleared. |
| Interrupted uploads | Detect a stale entry at the first check after 120 seconds | Entry 128 arrived at 11:55:04. Node-RED logged **Failure** at 11:57:10, about 126 seconds later. |
| Recovery | Record the first fresh reading after the failure | Entry 129 arrived at 11:58:37. Node-RED logged **Recovered** at 11:58:40, 90 seconds after detection. |

### A closer look at the interruption

![UTC timeline from entry 128 through failure detection 126 seconds later and recovery after another 90 seconds](./docs/images/recovery.svg)

Node-RED checks every 10 seconds and flags readings aged **120 seconds or more**. Earlier tests in the same log used a 60-second threshold. A stale entry tells us that updates stopped, but it cannot identify the cause.

## Live setup

Use a ThingSpeak channel you control. The [integrated firmware](./Connected%20Components%20%28Full%20Project%29/sketch.ino) writes the following six fields in one update.

| Field | Value | Format |
| --- | --- | --- |
| 1 | Current sitting time | Seconds, zero when the seat is empty |
| 2 | Movement since the last successful upload | 0 or 1 |
| 3 | Typing activity in the last completed window | 0 for Idle, 1 for Low or High |
| 4 | Room temperature | °C |
| 5 | Ambient light | Lux |
| 6 | Sitting, typing or movement currently active | 0 or 1 |

<details>
<summary><strong>1. Configure the ESP32 and ThingSpeak</strong></summary>

Create a channel with fields 1–6 enabled in the order above. Use a private working copy of the [Wokwi project](https://wokwi.com/projects/482501020587270145) or load the [simulation files](./Connected%20Components%20%28Full%20Project%29/) with the [listed libraries](./Connected%20Components%20%28Full%20Project%29/libraries.txt).

Set `channelId` and `writeApiKey` to your own values in your private copy before running the sketch. Keep the write key out of shared files and browser code. Start the simulation, open the Serial Monitor at 115200 baud and look for `ThingSpeak status: 200`. Confirm that the latest channel entry changes.

</details>

<details>
<summary><strong>2. Connect the React dashboard</strong></summary>

Set `demoMode` back to `false`. In `DeskPulseDashboard/.env.local`, supply both settings required by the current client and restart `npm run dev`.

```dotenv
VITE_THINGSPEAK_CHANNEL_ID=YOUR_CHANNEL_ID
VITE_THINGSPEAK_READ_KEY=YOUR_READ_KEY
```

The [Vite build exposes client variables](https://vite.dev/guide/env-and-mode.html#env-variables) to browser users. Use a channel suitable for sharing or move private reads behind a server before publishing the dashboard.

**Live data limits.** The ESP32 prints the three typing levels in the Serial Monitor. Field 3 carries a single activity flag, while the React card expects a pulse count and can display active typing as Idle. Check the Serial Monitor for the exact level. The channel also omits the reminder LED state and break limit. The browser estimates sessions from seat transitions while the page stays open.

</details>

<details>
<summary><strong>3. Start the Node-RED monitor</strong></summary>

With Node-RED installed, set the following in PowerShell before starting it. Omit the read key for a public channel.

```powershell
$env:DP_CHANNEL_ID = "YOUR_CHANNEL_ID"
$env:DP_READ_KEY = "YOUR_READ_KEY"
$env:DP_BREAK_SEC = "3"
node-red
```

Import [the flow](./Node-RED/flows.json) once through the [editor](http://127.0.0.1:1880) and deploy it. Open the [monitor](http://127.0.0.1:1880/deskpulse) and check for **LIVE**. The flow uses built-in nodes. `DP_BREAK_SEC` changes only the monitor’s sitting reminder.

To test a live interruption, stop Wokwi while leaving Node-RED and the network running. Wait for **FAILURE**, restart Wokwi, then check the event log for **RECOVERED**. See the [monitor guide](./Node-RED/README.md) for the full procedure.

</details>

## Team

| Team member | Contributions |
| --- | --- |
| **Sana Saleh** | Simulated keyboard vibrations, tuned the typing thresholds, built the typing card and integrated typing into the outgoing data. Prepared the Node-RED flow and exported the test logs. |
| **Nedal Shoqo** | Connected the seat pressure, temperature and light sensors and programmed the sitting timer and break reminder. Built the dashboard cards and session history, then combined the team’s code and circuits in Wokwi. |
| **Tariq Abu Alsoud** | Integrated ultrasonic movement detection, documented GPIO assignments and configured Wi-Fi transmission. Built the shared dashboard layout and movement indicator. |
| **Full team** | Agreed on the six ThingSpeak fields, connected the dashboard to live ESP32 readings and tested a full session from sitting down to standing up. Verified that the completed session appeared in the dashboard history. |

<p align="center"><a href="#quick-start">Quick start</a> &nbsp;·&nbsp; <a href="https://wokwi.com/projects/482501020587270145">Wokwi simulation</a> &nbsp;·&nbsp; <a href="./Node-RED/evidence/">Test evidence</a></p>

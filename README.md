# DeskPulse IoT

DeskPulse is an IoT smart desk that helps students and employees recognize work habits that may contribute to fatigue. It uses an ESP32 to track sitting duration, movement, and typing activity, along with room temperature and lighting. When a user has been seated for too long, DeskPulse reminds them to stand up and take a break. A web dashboard shows live readings and session history so users can review their habits and see how their workspace conditions change over time.

## Team

- Sana Saleh
- Nedal Shoqo
- Tariq Abu Alsoud

## Completed Tasks

### Detect typing activity in Wokwi

**Assignee** — Sana Saleh

- [x] Use a slide potentiometer in Wokwi to simulate keyboard vibrations and read its signal with the ESP32.
- [x] Count the simulated vibrations every 10 seconds and classify typing activity as Idle, Low, or High.
- [x] Use the slider to simulate slow typing, fast typing, mouse clicks, and desk bumps. Adjust the threshold so that a single simulated bump is classified as Idle.

### Measure room temperature and lighting

**Assignee** — Nedal Shoqo

- [x] Choose the temperature and light sensors and decide where to place them on the desk.
- [x] Connect both sensors to the ESP32 and report temperature in °C.
- [x] Verify that both readings respond when room conditions change.

### Track sitting duration and trigger a break reminder

**Assignee** — Nedal Shoqo

- [x] Connect a seat pressure sensor to the ESP32 and detect when the user sits down or stands up.
- [x] Start the timer when the seat becomes occupied and keep it running while the user sits still.
- [x] Turn on the reminder LED when the timer reaches a configurable limit.
- [x] Turn off the LED and record the session duration when the user stands.
- [x] Test quiet sitting, standing before the limit, and staying seated until the reminder activates.

### Detect movement near the chair

**Assignee** — Tariq Abu Alsoud

- [x] Choose a movement sensor and test where to mount it.
- [x] Connect it to the ESP32 and report when movement occurs.
- [x] Verify that the sensor detects the user shifting in the chair and stays quiet when the user sits still.

### Build the web dashboard preview

- [x] **Nedal** — Build the sitting timer, break reminder status, session history, and temperature and lighting cards.
- [x] **Tariq** — Build the shared dashboard layout and movement indicator.
- [x] **Sana** — Build the typing activity card and supply sample values for Idle, Low, and High.
- [x] **Full team** — Use sample data to demonstrate all four functions, including a break reminder and a completed session in the history.

### Integrate the components and connect the ESP32 to the dashboard

- [x] **Nedal** — Integrate the seat sensor, reminder LED, and temperature and light sensors into the shared ESP32 firmware.
- [x] **Tariq** — Integrate the movement sensor, document the shared pin assignments, and set up Wi-Fi transmission.
- [x] **Sana** — Integrate the keyboard vibration sensor and include the typing activity level in the outgoing readings.
- [x] **Full team** — Agree on the data format, replace dashboard sample data with live ESP32 readings, and test a complete session from sitting down to seeing the recorded session in the dashboard.

8# deskpulse-iot


# Smart Desk IoT
DeskPulse is an IoT smart desk that helps students and employees recognize work habits that may contribute to fatigue. It uses an ESP32 to track sitting duration, movement, and typing activity, along with room temperature and lighting. When a user has been seated for too long, DeskPulse reminds them to stand up and take a break. A web dashboard shows live readings and session history so users can review their habits and see how their workspace conditions change over time.


## Team

- Sana Saleh
- Nedal Shoqo
- Tariq Abu Alsoud

## Task Distribution
1. Track sitting duration and trigger a break reminder
Assignee — Nedal Shoqo
- [ ] Connect a seat pressure sensor to the ESP32 and detect when the user sits down or stands up.
- [ ] Start the timer when the seat becomes occupied and keep it running while the user sits still.
- [ ] Turn on the reminder LED when the timer reaches a configurable limit.
- [ ] Turn off the LED and record the session duration when the user stands.
- [ ] Test quiet sitting, standing before the limit, and staying seated until the reminder activates.


2. Detect movement near the chair
Assignee — Tariq Abu Alsoud
- [ ] Choose a movement sensor and test where to mount it.
- [ ] Connect it to the ESP32 and report when movement occurs.
- [ ] Verify that the sensor detects the user shifting in the chair and stays quiet when the user sits still.



3. Detect typing activity with a vibration sensor
Assignee — Sana Saleh
- [ ] Mount a piezo vibration sensor under an external keyboard and read its signal with the ESP32.
- [ ] Estimate typing activity as Idle, Low, or High every 10 seconds.
- [ ] Test slow typing, fast typing, mouse clicks, and desk bumps. Tune the detection threshold based on the results.


4. Measure room temperature and lighting
Assignee — Nedal Shoqo  -----{DONE}------
- [ ] Choose the temperature and light sensors and decide where to place them on the desk. {Done}
- [ ] Connect both sensors to the ESP32 and report temperature in °C . {Done}
- [ ] Verify that both readings respond when the room conditions change. {Done}



5. Build the web dashboard preview
Assignees — Nedal Shoqo, Tariq Abu Alsoud, and Sana Saleh
- [ ] Nedal — Build the sitting timer, break reminder status, session history, and temperature and lighting cards.
- [ ] Tariq — Build the shared dashboard layout and movement indicator.
- [ ] Sana — Build the typing activity card and supply sample values for Idle, Low, and High.
- [ ] Full team — Use sample data to demonstrate all four functions, including a break reminder and a completed session in the history.



6. Integrate the components and connect the ESP32 to the dashboard
Assignees — Nedal Shoqo, Tariq Abu Alsoud, and Sana Saleh
- [ ] Nedal — Integrate the seat sensor, reminder LED, and temperature and light sensors into the shared ESP32 firmware.
- [ ] Tariq — Integrate the movement sensor, document the shared pin assignments, and set up Wi-Fi transmission.
- [ ] Sana — Integrate the keyboard vibration sensor and include the typing activity level in the outgoing readings.
- [ ] Full team — Agree on the data format, replace dashboard sample data with live ESP32 readings, and test a complete session from sitting down to seeing the recorded session in the dashboard.

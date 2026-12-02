# DeskPulse · Typing Activity Detection

DeskPulse estimates how actively someone is typing by counting vibrations under an external keyboard. Every 10 seconds, the ESP32 reports a vibration count and a typing level (`Idle`, `Low`, or `High`). A single bump and a series of keystrokes can both shake a desk. Counting separate events helps the desk distinguish an isolated disturbance from repeated activity.

**Task owner:** Sana Saleh · **Project task:** 3 · **Desk concept component:** 7

## Components and design choices

| Component | Why it is used |
| --- | --- |
| Piezo vibration sensor | In the planned physical desk, a piezo sensor mounted under the keyboard converts small mechanical vibrations into an electrical signal. This lets DeskPulse estimate activity without reading which keys the user presses. |
| Slide potentiometer | In Wokwi, the slider supplies a repeatable analog input. Moving it up and back down creates one test pulse. Changing the travel distance controls the signal strength, while repeating the movement controls the event count. |
| ESP32 DevKitC V4 | The same controller used by the rest of DeskPulse reads the signal on analog input `GPIO 34`, counts events, and times each 10-second window. |
| Serial Monitor | Displays both the count and the classification. This makes it possible to check exactly why a test produced `Idle`, `Low`, or `High` before connecting the dashboard. |

## Wiring in Wokwi

| Slider pin | ESP32 pin | Purpose |
| --- | --- | --- |
| `VCC` | `3V3` | Power |
| `GND` | `GND` | Common ground |
| `SIG` | `GPIO 34` | Analog signal |

## How detection works

1. The sketch reads the signal repeatedly. The slider test produced readings from **0 to 4095**.
2. A reading at or below **200** arms the counter. Once armed, a reading at or above **1000** counts as one vibration. The signal must fall back to **200 or below** before another event can count. Holding the slider high therefore produces just one event.
3. Every **10 seconds**, the ESP32 prints the result and resets the count for the next window.

| Vibrations in one window | Reported level |
| --- | --- |
| 0–1 | `Idle` |
| 2–5 | `Low` |
| 6 or more | `High` |

**Why does one vibration count as idle?** In the first test, one simulated desk bump produced `1 / Low`. Raising the minimum for `Low` from one event to two changed the result to `1 / Idle`. The count still records the bump. The trade-off is that one genuine keystroke in a 10-second window also produces `Idle`.

## Run the simulation

1. Open the [Wokwi ESP32 starter project](https://wokwi.com/projects/new/esp32).
2. Replace the contents of the starter’s `sketch.ino` tab with the [sketch from this folder](./sketch.ino). Do the same for the `diagram.json` tab using the [wiring file](./diagram.json).
3. Move the slider to zero, start the simulation with **▶**, and watch the **Serial Monitor**. The first activity report appears after 10 seconds.
4. To reproduce a test below, begin just after a report prints. For each typing pulse, move the slider from zero to halfway and back to zero. Complete all pulses before the next report.

## Test results

| Test | Input during one 10-second window | Vibration count | Typing activity |
| --- | --- | ---: | --- |
| Quiet desk | Leave the slider at zero | 0 | Idle |
| Slow typing | Make 3 separate typing pulses | 3 | Low |
| Fast typing | Make 6 separate typing pulses | 6 | High |
| Desk bump after tuning | Move the slider to maximum and back once | 1 | Idle |
| Weak mouse-click simulation | Make 3 small movements below the detection threshold | 0 | Idle |

### Serial Monitor output

```text
Typing activity monitor ready
Vibrations: 0 | Typing activity: Idle
Vibrations: 3 | Typing activity: Low
Vibrations: 6 | Typing activity: High
```

The tests above validate the counting and classification logic with a slider. Physical validation is still pending. With the piezo mounted under the keyboard, repeat the typing, mouse-click, and desk-bump tests to tune the thresholds for that keyboard and desk.

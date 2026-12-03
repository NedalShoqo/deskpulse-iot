# DeskPulse · Movement Detection

DeskPulse detects changes in the user's sitting position using an HC-SR04 ultrasonic distance sensor mounted underneath the desk and aimed toward the chair.

**Task owner:** Tariq Abu Alsoud · **Desk concept component:** 4

## Wokwi simulation

[Open the movement detection simulation](https://wokwi.com/projects/482397959592482817)

## Components and design choices

| Component | Why it is used |
| --- | --- |
| HC-SR04 ultrasonic sensor | Measures distance changes without requiring a sensor attached to the chair. |
| ESP32 DevKitC V4 | Measures the returning pulse and processes movement events. |
| Serial Monitor | Displays distance, distance change and movement status. |

An ultrasonic sensor was selected over a PIR sensor because it provides measurable distance changes. An accelerometer would be more suitable if mounted directly on the chair.

## Wiring in Wokwi

| Sensor pin | ESP32 pin | Purpose |
| --- | --- | --- |
| VCC | 5V | Power |
| GND | GND | Common ground |
| TRIG | GPIO 25 | Trigger pulse |
| ECHO | GPIO 27 | Echo pulse |

## How detection works

1. The ESP32 measures distance every 200 milliseconds.
2. The first valid measurement initializes a reference distance.
3. The absolute difference between the current and reference distance is calculated.
4. A change of at least 5 cm triggers movement detection and updates the reference distance.
5. Movement remains detected for 2 seconds after the last significant change.
6. Invalid distance readings are ignored.

| Movement value | Meaning |
| --- | --- |
| 0 | Still |
| 1 | Movement detected |

Using a reference distance instead of consecutive readings helps detect gradual changes in sitting position.

## Run the simulation

1. Open the Wokwi simulation.
2. Start the simulation and open the Serial Monitor.
3. Click the ultrasonic sensor to adjust its distance.
4. Change the distance and observe the movement status.
5. Keep the distance constant to verify that the status returns to Still.

## Test results

| Test | Distance | Result |
| --- | --- | --- |
| Normal sitting position | 50.64 cm | Still |
| Significant movement | 60.83 cm | Detected |
| Continued movement | 67.90 cm | Detected |
| Holding period | 70.98 cm | Detected |
| Holding period expired | 70.98 cm | Still |

### Serial Monitor output

```text
Distance: 50.64 cm | Change: 0.00 cm | Movement: Still | movement: 0
Distance: 60.83 cm | Change: 10.19 cm | Movement: Detected | movement: 1
Distance: 67.90 cm | Change: 7.07 cm | Movement: Detected | movement: 1
Distance: 70.98 cm | Change: 3.09 cm | Movement: Still | movement: 0
```

## Limitations and future integration

- The sensor measures distance changes in its measurement direction and may miss sideways movements.
- Occupancy detection remains the responsibility of the seat pressure sensor.
- The 5 cm threshold requires calibration on physical hardware.
- Physical ESP32 hardware requires reducing the 5V ECHO signal to 3.3V.
- Blocking echo measurements must be considered when integrating typing detection.
- The dashboard currently uses simulated data. Live communication will be implemented in a later phase.

The standalone movement detection logic has been validated in Wokwi. Physical testing and full firmware integration are pending.

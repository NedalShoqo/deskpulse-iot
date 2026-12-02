# DeskPulse Sitting Timer

This Wokwi prototype uses an ESP32 and an HX711 load-cell amplifier to detect when someone sits down and measure how long they stay seated. The Serial Monitor shows the seat load in kilograms and prints the session duration when the person stands up.

## Link 

https://wokwi.com/projects/482329167489402881



## Parts and wiring

- **ESP32 DevKit** reads the HX711 and tracks elapsed time with `millis()`.
- **HX711 Load Sensor** simulates the load cell under the seat. The HX711 sends its digital reading on `DT` when the ESP32 clocks it on `SCK`.

| HX711 pin | ESP32 pin in Wokwi |
|---|---|
| `DT` | `GPIO26` |
| `SCK` | `GPIO18` |
| `VCC` | `5V` / `VIN` |
| `GND` | `GND` |


## How the timer works

1. The sketch reads the simulated load in kilograms with `scale.get_units()`. The calibration factor of `420` is for Wokwi's 50 kg model.
2. The first reading **above 20 kg** starts a session. The sketch stores the current `millis()` value in `sittingStart`.
3. While readings stay above 20 kg, the original start time stays the same.
4. The first reading at **20 kg or below** ends the session. The sketch prints `(millis() - sittingStart) / 1000.0f` in seconds and resets the sitting state for the next session.

Declare `sittingStart` and `wasSitting` above `setup()` so their values carry over between loop iterations. The 20 kg threshold is a test setting for this prototype.


## References

- [Wokwi HX711 Load Cell Amplifier](https://docs.wokwi.com/parts/wokwi-hx711)
- [Wokwi LED](https://docs.wokwi.com/parts/wokwi-led)
- [Wokwi RGB LED](https://docs.wokwi.com/parts/wokwi-rgb-led)

# DeskPulse Temperature Monitor

## Link
https://wokwi.com/projects/482309546087154689

## OverView

This Wokwi prototype measures room temperature with an ESP32 and an analog NTC thermistor module. It prints the estimated temperature in Celsius and turns on a red LED when the reading reaches the configured cold or hot limit.

## Parts and why we chose them

| Part | Role |
|---|---|
| ESP32 DevKit | Reads the sensor voltage, calculates temperature, and drives the LED. Its Wi-Fi support is useful when integrating with the DeskPulse dashboard. |
| Analog NTC temperature module | The thermistor's resistance falls as it gets warmer. The module's voltage divider converts the resistance change into a signal the ESP32 can measure. |
| Red LED | Gives an immediate visual alert. The serial monitor shows the temperature so you can tell whether it is a cold or hot alert. |
| Series resistor | Limits current through the LED. |
| Breadboard and jumper wires | Make it easy to test or change the circuit without soldering. |
| Photoresistor (LDR) module | Measures the light falling on the desk. The analog output lets the ESP32 estimate illumination in lux. |


## How the sketch works

1. On startup, `setup()` configures the pins and starts the serial monitor at **115200 baud**.
2. In `loop()`, `analogRead(34)` reads the sensor voltage as a raw number. The formula assumes a 12-bit reading from 0 to 4095.
3. The sketch uses the Wokwi NTC module's default beta value of **3950** to convert the reading into Celsius. The thermistor's reference temperature is **25 °C**, or **298.15 K**. The final subtraction converts kelvin to Celsius.
4. The ESP32 updates the LED on GPIO 16, prints the estimated temperature, and waits **10 ms** before repeating.


## When the LED turns on

| Calculated temperature | Red LED |
|---|---|
| **18 °C or colder** | On |
| **Above 18 °C and below 32 °C** | Off |
| **32 °C or hotter** | On |

Both limits are inclusive and come from the current sketch. They are configurable project thresholds for demonstrating a cold or hot workspace alert. The LED turns off automatically when the reading returns inside the range.

## Test in Wokwi

1. Start the simulation and open the serial monitor.
2. Click the sensor and set it to **25 °C**. Expect a reading close to 25 °C and the LED **off**.
3. Set it to **17 °C**. Expect the LED **on**.
4. Set it back to **25 °C**. Expect the LED **off** again.
5. Set it to **33 °C**. Expect the LED **on** again.

Use temperatures slightly beyond the thresholds when testing the alert. The ADC rounds the measured voltage, so the calculated value can differ slightly from the simulator's setting.



## References

- [Wokwi analog NTC temperature sensor](https://docs.wokwi.com/parts/wokwi-ntc-temperature-sensor)
- [Arduino ESP32 ADC documentation](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/adc.html)

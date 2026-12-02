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

## Wiring

Use this table to check the connections in Wokwi. Match the pin labels on the board.

| From | To |
|---|---|
| NTC signal pin `S` | ESP32 `GPIO 34` |
| NTC power pin (middle) | ESP32 `3V3` |
| NTC ground pin `−` | ESP32 `GND` |
| ESP32 `GPIO 16` | Series resistor, then LED anode (+) |
| LED cathode (−) | The same ground as the sensor |

GPIO 34 has an analog-to-digital converter (ADC) channel on this ESP32. GPIO 16 is a digital output for the LED. The sketch also configures GPIO 2 as an output, but the temperature circuit does not use it.

## How the sketch works

1. On startup, `setup()` configures the pins and starts the serial monitor at **115200 baud**.
2. In `loop()`, `analogRead(34)` reads the sensor voltage as a raw number. The formula assumes a 12-bit reading from 0 to 4095.
3. The sketch uses the Wokwi NTC module's default beta value of **3950** to convert the reading into Celsius. The thermistor's reference temperature is **25 °C**, or **298.15 K**. The final subtraction converts kelvin to Celsius.
4. The ESP32 updates the LED on GPIO 16, prints the estimated temperature, and waits **10 ms** before repeating.

```cpp
const float BETA = 3950.0;
float ratio = raw / (4095.0 - raw);
float temp = 1.0 / (log(ratio) / BETA + 1.0 / 298.15) - 273.15;
```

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

## Troubleshooting and integration

- **Raw reading is stuck at 0 or 4095.** Check the signal pin, power, and shared ground. The formula only works for readings strictly between those endpoints. Check for both endpoints before applying the formula when integrating the sketch.
- **Temperature prints, but the LED stays off at 17 °C or 33 °C.** Check GPIO 16, the resistor connection, and the LED polarity.
- **Readings scroll too fast.** Increase the delay to 500 ms for manual testing.
- **DeskPulse integration.** This prototype reports temperature over serial and alerts locally. The integrated project can also send the Celsius reading to the dashboard over Wi-Fi. The temperature alert and sitting-duration reminder serve different functions.



## Code 

void setup() {
  // put your setup code here, to run once:
  Serial.begin(115200);
  Serial.println("Hello, ESP32!");

  pinMode(2 , OUTPUT);
  pinMode(34 , INPUT);
  pinMode(16 , OUTPUT);

  
}

void loop() {
  int read = analogRead(34);
     const float BETA = 3950.0;

    float ratio = read / (4095.0 - read);
    float temp = 1.0 / (log(ratio) / BETA + 1.0 / 298.15) - 273.15;

    if(temp >= 32 || temp <= 18){digitalWrite(16 , HIGH);}
    else{digitalWrite(16 , LOW); }

    Serial.println(temp);


  delay(10); 
}


## References

- [Wokwi analog NTC temperature sensor](https://docs.wokwi.com/parts/wokwi-ntc-temperature-sensor)
- [Arduino ESP32 ADC documentation](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/adc.html)

// DeskPulse | ESP32 smart desk monitor
// HX711 reads the scale, WiFi connects the ESP32, and ThingSpeak uploads the readings.
#include <HX711.h>
#include <WiFi.h>
#include <ThingSpeak.h>

HX711 scale;

// ThingSpeak
// The channel ID selects the destination. The write key authorizes updates.
// Wait at least 20 seconds between upload attempts.
WiFiClient client;
const unsigned long channelId = 3609831;
const char* writeApiKey = "5F1MLX714CHJV4J1";
const unsigned long uploadIntervalMs = 20000;
unsigned long lastUploadAttemptMs = 0;

// Sensors
// GPIO34 reads the analog signal used to simulate typing vibrations.
const int sensorPin = 34;

// Sitting
// Remember when a sitting session started and whether the last reading counted as sitting.
unsigned long sittingStart = 0;
bool wasSitting = false;

// Typing
// Count a vibration at 1000 or above after the signal drops to 200 or below.
// Classify the vibration count over a 10-second window.
const int triggerLevel = 1000;
const int resetLevel = 200;
const int highActivityCount = 6;
const unsigned long windowMs = 10000;

int vibrationCount = 0;
bool readyToCount = false;
unsigned long windowStart = 0;

// Movement
// Check distance every 200 ms. A change of at least 5 cm counts as movement.
// Keep movement active for 2 seconds after the latest qualifying change.
const float movementThreshold = 5.0f;
const unsigned long sampleInterval = 200;
const unsigned long movementHoldTime = 2000;

float referenceDistance = -1.0f;
unsigned long lastSample = 0;
unsigned long lastMovement = 0;
bool movementDetected = false;
// Remember any detected movement until an upload succeeds.
bool movementSinceLastUpload = false;

// Activity flags and timers
// Each activity has a flag and a duration in milliseconds.
bool temperatureActive = false;
unsigned long temperatureTimerMs = 0;

bool lightingActive = false;
unsigned long lightingTimerMs = 0;

bool typingActive = false;
unsigned long typingTimerMs = 0;

bool sittingActive = false;
unsigned long sittingTimerMs = 0;

bool movementActive = false;
unsigned long movementTimerMs = 0;

// Sitting, typing, or movement can mark the user as active.
bool currentUserActive = false;

// Measure distance with the ultrasonic sensor.
float readDistance() {
  // Send a 10-microsecond trigger pulse on GPIO25.
  digitalWrite(25, LOW);
  delayMicroseconds(2);
  digitalWrite(25, HIGH);
  delayMicroseconds(10);
  digitalWrite(25, LOW);

  // Read the echo on GPIO27. Return centimeters, or -1 if the echo times out.
  const unsigned long duration = pulseIn(27, HIGH, 25000);
  return duration == 0 ? -1.0f : duration / 58.0f;
}

// Add the elapsed time if the activity was active during the last loop interval.
// Reset the duration when a new activity period starts. Keep its final value after it ends.
void updateTimer(bool isOn, bool& active, unsigned long& timerMs,
                 unsigned long elapsedMs) {
  if (active) {
    timerMs += elapsedMs;
  } else if (isOn) {
    timerMs = 0;
  }

  active = isOn;
}

// Compare each valid distance reading with the stored reference distance.
void updateMovement() {
  const unsigned long now = millis();

  if (now - lastSample < sampleInterval) {
    return;
  }

  lastSample = now;
  const float distance = readDistance();

  if (movementDetected && now - lastMovement >= movementHoldTime) {
    movementDetected = false;
  }

  // Skip readings outside the accepted range of 2 to 410 cm.
  if (distance < 2 || distance > 410) {
    Serial.println("Movement: Invalid distance reading");
    return;
  }

  // Use the first valid reading as the starting reference.
  if (referenceDistance < 0) {
    referenceDistance = distance;
  }

  const float difference = fabs(distance - referenceDistance);

  // On a qualifying change, record the event and use this distance as the new reference.
  if (difference >= movementThreshold) {
    movementDetected = true;
    movementSinceLastUpload = true;
    lastMovement = now;
    referenceDistance = distance;
  }

  Serial.printf("Movement: %s | Distance: %.2f cm | Change: %.2f cm\n",
                movementDetected ? "Detected" : "Still",
                distance, difference);
}

// Send one set of readings when Wi-Fi is connected and the upload interval has passed.
void uploadToThingSpeak(const char* temperatureText, float lightLux) {
  const unsigned long now = millis();

  if (WiFi.status() != WL_CONNECTED ||
      now - lastUploadAttemptMs < uploadIntervalMs) {
    return;
  }

  lastUploadAttemptMs = now;

  // Report the current sitting duration in seconds. Report zero when the seat is empty.
  const unsigned long sittingSeconds =
      sittingActive ? sittingTimerMs / 1000UL : 0UL;

  // Fields 1-3: sitting time (seconds), movement since the last upload, and typing activity.
  // Fields 4-6: temperature (C), light level (lux), and overall user activity.
  ThingSpeak.setField(1, String(sittingSeconds));
  ThingSpeak.setField(2, movementSinceLastUpload  ? 1 : 0);
  ThingSpeak.setField(3, typingActive ? 1 : 0);
  ThingSpeak.setField(4, String(temperatureText));
  ThingSpeak.setField(5, lightLux);
  ThingSpeak.setField(6, currentUserActive ? 1 : 0);

  const int status = ThingSpeak.writeFields(channelId, writeApiKey);

  // A successful write clears the saved movement event. A failed write keeps it for the next attempt.
  if (status == 200) {
    movementSinceLastUpload = false;
    Serial.printf("ThingSpeak status: 200 | Temperature sent: %s C\n",
                  temperatureText);
  } else {
    Serial.printf("ThingSpeak status: %d\n", status);
  }
}

// Run once at startup to configure the network, pins, and scale.
void setup() {
  Serial.begin(115200);

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin("Wokwi-GUEST", "", 6);
  ThingSpeak.begin(client);

  // Ultrasonic sensor: GPIO25 sends the trigger and GPIO27 reads the echo.
  pinMode(25, OUTPUT);
  pinMode(27, INPUT);
  digitalWrite(25, LOW);

  // Configure GPIO2 and GPIO15 as outputs. Read temperature on GPIO32 and light on GPIO35.
  pinMode(2, OUTPUT);
  pinMode(15, OUTPUT);
  pinMode(32, INPUT);
  pinMode(35, INPUT);
  // GPIO16 controls the temperature LED. GPIO0 controls the lighting LED.
  pinMode(16, OUTPUT);
  pinMode(0, OUTPUT);

  // GPIO17 controls the three break-reminder LEDs together.
  pinMode(17, OUTPUT);

  // HX711 scale: GPIO26 reads data, GPIO18 supplies the clock, and 420 is the calibration factor.
  scale.begin(26, 18);
  scale.set_scale(420);

  windowStart = millis();
}

// Repeat the sensor readings, activity checks, upload check, and break reminder.
void loop() {

  // Measure the time since the previous loop for the activity timers.
  static unsigned long previousLoopMs = millis();
  const unsigned long loopMs = millis();
  const unsigned long elapsedMs = loopMs - previousLoopMs;
  previousLoopMs = loopMs;

  // Temperature
  // Convert the temperature sensor reading to degrees Celsius using the thermistor beta formula.
  int readTemp = analogRead(32);

  const float BETA = 3950.0f;
  const float ratio = readTemp / (4095.0f - readTemp);
  const float temp = 1.0f / (logf(ratio) / BETA + 1.0f / 298.15f) - 273.15f;

  if (temp <= 18) {
    Serial.printf("%.1f C | Room Is Cold\n", temp);
    digitalWrite(16, HIGH);
  }

  // This second if has its own else. At 18 C or below, the sketch prints Cold first,
  // then prints Normal and switches the temperature LED off in the same loop.
  else if (temp >= 32) {
    Serial.printf("%.1f C | Room Is Hot\n", temp);
    digitalWrite(16, HIGH);
  } else {
    digitalWrite(16, LOW);

    Serial.printf("%.1f C | Room Is Normal\n", temp);

  }

  // Track time at or above 32 C.
  updateTimer(temp >= 32.0f, temperatureActive, temperatureTimerMs, elapsedMs);

  // Lighting
  // Keep the ADC reading between 1 and 4094 before converting it to lux.
  const int raw = constrain(analogRead(35), 1, 4094);
  const float lux = 10.0f * pow(5.0f * (4095 - raw) / raw, 1.0f / 0.7f);

  const bool isDim = lux < 300.0f;
  const bool isBright = lux > 500.0f;
  const char* lightingStatus = isDim ? "Too Dim" : (isBright ? "Too High" : "Normal");

  // Light the LED below 300 lux or above 500 lux. The timer tracks dim lighting only.
  digitalWrite(0, (isDim || isBright) ? HIGH : LOW);
  Serial.printf("Lighting: %.1f lux | %s\n", lux, lightingStatus);
  updateTimer(isDim, lightingActive, lightingTimerMs, elapsedMs);

  // Typing
  // At the end of each 10-second window, classify the vibration count.
  // 0-1 = Idle, 2-5 = Low, and 6 or more = High.
  if (millis() - windowStart >= windowMs) {
    const char* activity = "Idle";

    if (vibrationCount >= highActivityCount) {
      activity = "High";
    } else if (vibrationCount >= 2) {
      activity = "Low";
    }

    Serial.printf("Vibrations: %d | Typing: %s\n", vibrationCount, activity);
    updateTimer(vibrationCount >= 2, typingActive, typingTimerMs, elapsedMs);

    vibrationCount = 0;
    windowStart += windowMs;
  } else {
    updateTimer(typingActive, typingActive, typingTimerMs, elapsedMs);
  }

  // Re-arm on a low reading so a sustained high signal counts only once.
  const int reading = analogRead(sensorPin);

  if (reading <= resetLevel) {
    readyToCount = true;
  } else if (readyToCount && reading >= triggerLevel) {
    vibrationCount++;
    readyToCount = false;
  }

  delay(10);

  // Sitting
  // A measured weight above 20 kg starts a sitting session. Exactly 20 kg counts as unoccupied.
  const float weight = scale.get_units();
  const unsigned long now = millis();
  const bool isSitting = weight > 20.0f;

  Serial.printf("Weight: %.2f kg\n", weight);

  // Save the start time on the first occupied reading.
  if (isSitting && !wasSitting) {
    sittingStart = now;
  }

  // Update the elapsed time while seated and once more on the first unoccupied reading.
  if (isSitting || wasSitting) {
    sittingTimerMs = now - sittingStart;
  }

  // Print the completed session duration once when the user gets up.
  if (!isSitting && wasSitting) {
    Serial.printf("%.2f seconds sitting\n", sittingTimerMs / 1000.0f);
  }

  wasSitting = isSitting;
  sittingActive = isSitting;

  // Movement and overall desk activity
  // Refresh movement and combine the three activity flags for the dashboard.
  updateMovement();
  updateTimer(movementDetected, movementActive, movementTimerMs, elapsedMs);
  currentUserActive = sittingActive || typingActive || movementActive;

  // Format temperature to one decimal place before checking whether an upload is due.
  char temperatureText[16];
  snprintf(temperatureText, sizeof(temperatureText), "%.1f", temp);
  uploadToThingSpeak(temperatureText, lux);

  // Break reminder
  // Commented example for a 30-minute reminder.
  //   if (typingTimerMs >= 1800000UL ||
  //     sittingTimerMs >= 1800000UL ||
  //     movementTimerMs >= 1800000UL) {
  //   digitalWrite(17, HIGH);
  //   tone(23, 2000, 250);
  // }

  // The running demo uses 3 seconds. At least one activity must still be active
  // and its own timer must have reached the threshold.
  static unsigned long lastBeepMs = 0;
  const unsigned long beepNow = millis();

  if ((sittingActive && sittingTimerMs >= 3000UL) ||
      (typingActive && typingTimerMs >= 3000UL) ||
      (movementActive && movementTimerMs >= 3000UL)) {

    digitalWrite(17, HIGH);

    // While the alert is active, start a 250 ms, 2000 Hz beep on GPIO23 at most once every 500 ms.
    if (beepNow - lastBeepMs >= 500UL) {
      lastBeepMs = beepNow;
      tone(23, 2000, 250);
    }
  } else {
    // When no activity qualifies, turn off all three LEDs. Any current beep finishes on its own.
    digitalWrite(17, LOW);
  }
}

#include <HX711.h>
#include <WiFi.h>
#include <ThingSpeak.h>

HX711 scale;

// ThingSpeak
WiFiClient client;
const unsigned long channelId = 3609831;
const char* writeApiKey = "5F1MLX714CHJV4J1";
const unsigned long uploadIntervalMs = 20000;
unsigned long lastUploadAttemptMs = 0;

// Sensors
const int sensorPin = 34;

// Sitting
unsigned long sittingStart = 0;
bool wasSitting = false;

// Typing
const int triggerLevel = 1000;
const int resetLevel = 200;
const int highActivityCount = 6;
const unsigned long windowMs = 10000;

int vibrationCount = 0;
bool readyToCount = false;
unsigned long windowStart = 0;

// Movement
const float movementThreshold = 5.0f;
const unsigned long sampleInterval = 200;
const unsigned long movementHoldTime = 2000;

float referenceDistance = -1.0f;
unsigned long lastSample = 0;
unsigned long lastMovement = 0;
bool movementDetected = false;
bool movementSinceLastUpload = false;

// Activity flags and timers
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

bool currentUserActive = false;

float readDistance() {
  digitalWrite(25, LOW);
  delayMicroseconds(2);
  digitalWrite(25, HIGH);
  delayMicroseconds(10);
  digitalWrite(25, LOW);

  const unsigned long duration = pulseIn(27, HIGH, 25000);
  return duration == 0 ? -1.0f : duration / 58.0f;
}

void updateTimer(bool isOn, bool& active, unsigned long& timerMs,
                 unsigned long elapsedMs) {
  if (active) {
    timerMs += elapsedMs;
  } else if (isOn) {
    timerMs = 0;
  }

  active = isOn;
}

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

  if (distance < 2 || distance > 410) {
    Serial.println("Movement: Invalid distance reading");
    return;
  }

  if (referenceDistance < 0) {
    referenceDistance = distance;
  }

  const float difference = fabs(distance - referenceDistance);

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

void uploadToThingSpeak(const char* temperatureText, float lightLux) {
  const unsigned long now = millis();

  if (WiFi.status() != WL_CONNECTED ||
      now - lastUploadAttemptMs < uploadIntervalMs) {
    return;
  }

  lastUploadAttemptMs = now;

  const unsigned long sittingSeconds =
      sittingActive ? sittingTimerMs / 1000UL : 0UL;

  ThingSpeak.setField(1, String(sittingSeconds));
  ThingSpeak.setField(2, movementSinceLastUpload  ? 1 : 0);
  ThingSpeak.setField(3, typingActive ? 1 : 0);
  ThingSpeak.setField(4, String(temperatureText));
  ThingSpeak.setField(5, lightLux);
  ThingSpeak.setField(6, currentUserActive ? 1 : 0);

  const int status = ThingSpeak.writeFields(channelId, writeApiKey);

  if (status == 200) {
  movementSinceLastUpload = false;
  Serial.printf("ThingSpeak status: 200 | Temperature sent: %s C\n",
                temperatureText);
  } else {
    Serial.printf("ThingSpeak status: %d\n", status);
  }
}

void setup() {
  Serial.begin(115200);

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin("Wokwi-GUEST", "", 6);
  ThingSpeak.begin(client);

  pinMode(25, OUTPUT);
  pinMode(27, INPUT);
  digitalWrite(25, LOW);

  pinMode(2, OUTPUT);
  pinMode(15, OUTPUT);
  pinMode(32, INPUT);
  pinMode(35, INPUT);
  pinMode(16, OUTPUT);
  pinMode(0, OUTPUT);


  pinMode(17, OUTPUT);

  scale.begin(26, 18);
  scale.set_scale(420);

  windowStart = millis();
}

void loop() {


  static unsigned long previousLoopMs = millis();
  const unsigned long loopMs = millis();
  const unsigned long elapsedMs = loopMs - previousLoopMs;
  previousLoopMs = loopMs;

// Temperature
int readTemp = analogRead(32);


const float BETA = 3950.0f;
const float ratio = readTemp / (4095.0f - readTemp);
const float temp = 1.0f / (logf(ratio) / BETA + 1.0f / 298.15f) - 273.15f;

if (temp <= 18) {
  Serial.printf("%.1f C | Room Is Cold\n", temp);
  digitalWrite(16, HIGH);
}

if (temp >= 32) {
  Serial.printf("%.1f C | Room Is Hot\n", temp);
  digitalWrite(16, HIGH);
} else {
  digitalWrite(16, LOW);

  Serial.printf("%.1f C | Room Is Normal\n", temp);

} 

updateTimer(temp >= 32.0f, temperatureActive, temperatureTimerMs, elapsedMs);
  // Lighting
  const int raw = constrain(analogRead(35), 1, 4094);
  const float lux = 10.0f * pow(5.0f * (4095 - raw) / raw, 1.0f / 0.7f);

  const bool isDim = lux < 300.0f;
  const bool isBright = lux > 500.0f;
  const char* lightingStatus = isDim ? "Too Dim" : (isBright ? "Too High" : "Normal");

  digitalWrite(0, (isDim || isBright) ? HIGH : LOW);
  Serial.printf("Lighting: %.1f lux | %s\n", lux, lightingStatus);
  updateTimer(isDim, lightingActive, lightingTimerMs, elapsedMs);

  // Typing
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

  const int reading = analogRead(sensorPin);

  if (reading <= resetLevel) {
    readyToCount = true;
  } else if (readyToCount && reading >= triggerLevel) {
    vibrationCount++;
    readyToCount = false;
  }

  delay(10);

  // Sitting
  const float weight = scale.get_units();
  const unsigned long now = millis();
  const bool isSitting = weight > 20.0f;

  Serial.printf("Weight: %.2f kg\n", weight);

  if (isSitting && !wasSitting) {
    sittingStart = now;
  }

  if (isSitting || wasSitting) {
    sittingTimerMs = now - sittingStart;
  }

  if (!isSitting && wasSitting) {
    Serial.printf("%.2f seconds sitting\n", sittingTimerMs / 1000.0f);
  }

  wasSitting = isSitting;
  sittingActive = isSitting;

  // Movement and overall desk activity
  updateMovement();
  updateTimer(movementDetected, movementActive, movementTimerMs, elapsedMs);
  currentUserActive = sittingActive || typingActive || movementActive;

    char temperatureText[16];
  snprintf(temperatureText, sizeof(temperatureText), "%.1f", temp);
  uploadToThingSpeak(temperatureText, lux);



 // Break reminder



//   if (typingTimerMs >= 1800000UL ||
//     sittingTimerMs >= 1800000UL ||
//     movementTimerMs >= 1800000UL) {


//   digitalWrite(17, HIGH);
//   tone(23, 2000, 250);

// }
    
static unsigned long lastBeepMs = 0;
const unsigned long beepNow = millis();

if (typingTimerMs >= 3000UL ||
    sittingTimerMs >= 3000UL ||
    movementTimerMs >= 3000UL) {
  digitalWrite(17, HIGH);

  if (beepNow - lastBeepMs >= 500UL) {
    lastBeepMs = beepNow;
    tone(23, 2000, 250);
  }
}





}

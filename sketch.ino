const int sensorPin = 34;
const int triggerLevel = 1000;
const int resetLevel = 200;
const int highActivityCount = 6;
const unsigned long windowMs = 10000;

int vibrationCount = 0;
bool readyToCount = false;
unsigned long windowStart;

void setup() {
  Serial.begin(115200);
  Serial.println("Typing activity monitor ready");
  windowStart = millis();
}

void loop() {
  if (millis() - windowStart >= windowMs) {
    const char* activity = "Idle";

    if (vibrationCount >= highActivityCount) {
      activity = "High";
    } else if (vibrationCount >= 2) {
      activity = "Low";
    }

    Serial.printf("Vibrations: %d | Typing activity: %s\n",
                  vibrationCount, activity);

    vibrationCount = 0;
    windowStart += windowMs;
  }

  int reading = analogRead(sensorPin);

  if (reading <= resetLevel) {
    readyToCount = true;
  } else if (readyToCount && reading >= triggerLevel) {
    vibrationCount++;
    readyToCount = false;
  }

  delay(10);
}

#include <Arduino.h>
#include <math.h>

// MOVEMENT DETECTION
const int trigPin = 25;
const int echoPin = 27;

// Detection settings
const float movementThreshold = 5.0;
const unsigned long sampleInterval = 200;
const unsigned long movementHoldTime = 2000;

// Movement state
float referenceDistance = -1.0;

unsigned long lastSample = 0;
unsigned long lastMovement = 0;

bool movementDetected = false;


// Measure distance in centimeters
float readDistance() {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);

  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  unsigned long duration =
      pulseIn(echoPin, HIGH, 25000);

  if (duration == 0) {
    return -1.0;
  }

  return duration / 58.0;
}


void setup() {
  Serial.begin(115200);

  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);

  digitalWrite(trigPin, LOW);

  Serial.println("DeskPulse - Movement Detection");
}


void loop() {
  unsigned long now = millis();

  // Sample every 200 milliseconds
  if (now - lastSample < sampleInterval) {
    delay(1);
    return;
  }

  lastSample = now;

  float distance = readDistance();

  // Expire old movement events
  if (movementDetected &&
      now - lastMovement >= movementHoldTime) {
    movementDetected = false;
  }

  // Ignore invalid distance readings
  if (distance < 2 || distance > 410) {
    Serial.println("Invalid reading");
    return;
  }

  // Initialize the reference distance
  if (referenceDistance < 0) {
    referenceDistance = distance;
  }

  // Calculate absolute distance change
  float difference =
      fabs(distance - referenceDistance);

  // Detect significant movement
  if (difference >= movementThreshold) {
    movementDetected = true;
    lastMovement = now;

    // Update the reference position
    referenceDistance = distance;
  }

  // Print the results
  Serial.printf(
    "Distance: %.2f cm | Change: %.2f cm | Movement: %s | movement: %d\n",
    distance,
    difference,
    movementDetected ? "Detected" : "Still",
    movementDetected ? 1 : 0
  );
}

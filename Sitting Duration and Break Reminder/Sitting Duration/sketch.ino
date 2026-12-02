#include <HX711.h>

HX711 scale;
  
  unsigned long sittingStart = 0;
  bool wasSitting = false;

void setup() {
  Serial.begin(115200);
  scale.begin(26, 18);  // DT, SCK
  Serial.println("HX711 test");
  scale.set_scale(420); 

}

void loop() {
 
 unsigned long now = millis();


  float  weight = (scale.get_units());
  Serial.print(weight);
  Serial.println(" kg");
 

 if (weight > 20 && !wasSitting) {
  sittingStart = now;
  wasSitting = true;
} else if (weight <= 20 && wasSitting) {
  Serial.print((now - sittingStart) / 1000.0f, 2);
  Serial.println(" seconds sitting");
  wasSitting = false;
}
  delay(1250);
}
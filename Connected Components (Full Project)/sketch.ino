#include <HX711.h>

HX711 scale;
  
unsigned long sittingStart = 0;
bool wasSitting = false;


// TYPING ACTIVITY 
const int sensorPin = 34;
const int triggerLevel = 1000;
const int resetLevel = 200;
const int highActivityCount = 6;
const unsigned long windowMs = 10000;

int vibrationCount = 0;
bool readyToCount = false;
unsigned long windowStart;






void setup() {
  // put your setup code here, to run once:
  Serial.begin(115200);
  Serial.println("Hello, ESP32!");



 // Room Temp and Lightning
  pinMode(2 , OUTPUT); // power
  pinMode(15 , OUTPUT); // power

  pinMode(4 , INPUT); // read tempereture  => 24 
  pinMode(35 , INPUT);  // read lightning

  pinMode(16 , OUTPUT); // led for temp
  pinMode(0 , OUTPUT); // led for temp => 0





 // sitting duration
 
  scale.begin(26, 18);  // DT, SCK
  Serial.println("HX711 test");
  scale.set_scale(420); 



  // Typing Activity 

  windowStart = millis();

}

void loop() {
  int readTemp = analogRead(4);
  const float BETA = 3950.0;

    // Temp and Lighting
    float ratio = readTemp / (4095.0 - readTemp);
    float temp = 1.0 / (log(ratio) / BETA + 1.0 / 298.15) - 273.15;

    if( temp <= 18){ Serial.println("Room Is Cold");  digitalWrite(16 , HIGH);}
    if(temp >= 32 ){ Serial.println("Room Is Hot");  digitalWrite(16 , HIGH);}
    else{digitalWrite(16 , LOW); }


     int raw = constrain(analogRead(35), 1, 4094);
     float lux = 10.0f * pow(5.0f * (4095 - raw) / raw, 1.0f / 0.7f);

        if (lux >500 ){Serial.print(lux, 1);  Serial.println("  Too High"); digitalWrite(0 , HIGH); }
        if ( lux < 300 ){Serial.print(lux, 1);  Serial.println("  Too Dim");  digitalWrite(0 , HIGH); }
        else{digitalWrite(0 ,  LOW);}

      Serial.print(lux, 1);
      
// Typing Activity 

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


  // Sitting Duration 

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


 


}



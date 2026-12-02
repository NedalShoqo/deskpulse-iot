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

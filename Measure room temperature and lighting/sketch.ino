void setup() {
  // put your setup code here, to run once:
  Serial.begin(115200);
  Serial.println("Hello, ESP32!");

  pinMode(2 , OUTPUT); // power
  pinMode(15 , OUTPUT); // power



  pinMode(34 , INPUT); // read tempereture
  pinMode(35 , INPUT);  // read lightning

  pinMode(16 , OUTPUT); // led for temp
  pinMode(13 , OUTPUT); // led for temp


  
}

void loop() {
  int readTemp = analogRead(34);
  const float BETA = 3950.0;



    float ratio = readTemp / (4095.0 - readTemp);
    float temp = 1.0 / (log(ratio) / BETA + 1.0 / 298.15) - 273.15;

    if( temp <= 18){ Serial.println("Room Is Cold");  digitalWrite(16 , HIGH);}
    if(temp >= 32 ){ Serial.println("Room Is Hot");  digitalWrite(16 , HIGH);}
    else{digitalWrite(16 , LOW); }

    Serial.println(temp);





     int raw = constrain(analogRead(35), 1, 4094);
     float lux = 10.0f * pow(5.0f * (4095 - raw) / raw, 1.0f / 0.7f);


        if (lux >500 ){Serial.print(lux, 1);  Serial.println("  Too High"); digitalWrite(13 , HIGH); }
        if ( lux < 300 ){Serial.print(lux, 1);  Serial.println("  Too Dim");  digitalWrite(13 , HIGH); }
        else{digitalWrite(13 ,  LOW);}

      Serial.print(lux, 1);
      

  delay(10); 
}

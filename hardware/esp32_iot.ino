/*
  ESP32/ESP8266 IoT Controller with Web Dashboard & Telegram
  
  Updated with:
  - Variation Modes (V1, V2)
  - Bridge to Web API for dashboard sync
  - Voice Command keywords (Indonesian)
*/

#ifdef ESP32
  #include <WiFi.h>
  #include <HTTPClient.h>
#else
  #include <ESP8266WiFi.h>
  #include <ESP8266HTTPClient.h>
#endif

#include <WiFiClientSecure.h>
#include <UniversalTelegramBot.h>
#include <ArduinoJson.h>
#include <DHT.h>

// ================= CONFIG =================
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// API Endpoint for Web Dashboard (Replace with your actual App URL)
const char* api_url = "https://YOUR-APP-URL.asia-southeast1.run.app/api/hardware/sync";

#define BOTtoken "8749143834:AAHqG6xpA7N8ztI2dBH92s9_QW3YembMsEA"
#define CHAT_ID "8611103848"

// ================= SENSORS & RELAYS =================
#define DHTPIN 4
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

const int relay1 = 5;
const int relay2 = 18;
const int relay3 = 19;
const int relay4 = 23;

bool v1_active = false;
bool v2_active = false;

WiFiClientSecure client;
UniversalTelegramBot bot(BOTtoken, client);

unsigned long lastTimeBotRan;
int botRequestDelay = 1000;
unsigned long lastTimeSyncRan;
int syncDelay = 5000; // Sync with web every 5s

// =====================================================
// SYNC WITH WEB DASHBOARD
// =====================================================
void syncWithWeb() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(api_url);
    http.addHeader("Content-Type", "application/json");

    float t = dht.readTemperature();
    float h = dht.readHumidity();

    StaticJsonDocument<200> doc;
    doc["temperature"] = t;
    doc["humidity"] = h;
    
    // Send current status of relays
    JsonArray relays = doc.createNestedArray("relays");
    JsonObject r1 = relays.createNestedObject(); r1["id"] = "1"; r1["isOn"] = (digitalRead(relay1) == LOW);
    JsonObject r2 = relays.createNestedObject(); r2["id"] = "2"; r2["isOn"] = (digitalRead(relay2) == LOW);
    JsonObject r3 = relays.createNestedObject(); r3["id"] = "3"; r3["isOn"] = (digitalRead(relay3) == LOW);
    JsonObject r4 = relays.createNestedObject(); r4["id"] = "4"; r4["isOn"] = (digitalRead(relay4) == LOW);

    String requestBody;
    serializeJson(doc, requestBody);

    int httpResponseCode = http.POST(requestBody);

    if (httpResponseCode > 0) {
      String response = http.getString();
      StaticJsonDocument<512> resDoc;
      deserializeJson(resDoc, response);

      // GET COMMANDS FROM DASHBOARD
      JsonArray commands = resDoc["commands"]["relays"];
      for (JsonObject cmd : commands) {
        String rid = cmd["id"];
        bool isOn = cmd["isOn"];
        int pin = (rid == "1") ? relay1 : (rid == "2") ? relay2 : (rid == "3") ? relay3 : relay4;
        digitalWrite(pin, isOn ? LOW : HIGH);
      }
      
      v1_active = resDoc["commands"]["variation1"];
      v2_active = resDoc["commands"]["variation2"];
    }
    http.end();
  }
}

// =====================================================
// VARIATION LOGIC
// =====================================================
void handleVariations() {
  if (v1_active) {
    // Variable 1: Running Light
    digitalWrite(relay1, LOW); delay(200); digitalWrite(relay1, HIGH);
    digitalWrite(relay2, LOW); delay(200); digitalWrite(relay2, HIGH);
    digitalWrite(relay3, LOW); delay(200); digitalWrite(relay3, HIGH);
    digitalWrite(relay4, LOW); delay(200); digitalWrite(relay4, HIGH);
  }
  
  if (v2_active) {
    // Variable 2: Blinking All
    digitalWrite(relay1, LOW); digitalWrite(relay2, LOW); digitalWrite(relay3, LOW); digitalWrite(relay4, LOW);
    delay(500);
    digitalWrite(relay1, HIGH); digitalWrite(relay2, HIGH); digitalWrite(relay3, HIGH); digitalWrite(relay4, HIGH);
    delay(500);
  }
}

// =====================================================
// HANDLE TELEGRAM
// =====================================================
void handleNewMessages(int numNewMessages) {
  for (int i = 0; i < numNewMessages; i++) {
    String chat_id = String(bot.messages[i].chat_id);
    if (chat_id != CHAT_ID) continue;

    String text = bot.messages[i].text;
    text.toLowerCase();

    // Voice Command Parsing
    if (text == "/start") {
      bot.sendMessage(chat_id, "Dashboard Active. Use commands or voice-like queries.", "");
    } 
    else if (text.indexOf("nyalakan lampu") >= 0) {
      digitalWrite(relay1, LOW); digitalWrite(relay2, LOW); digitalWrite(relay3, LOW); digitalWrite(relay4, LOW);
      bot.sendMessage(chat_id, "Lampu dinyalakan (Notification: Device Active)", "");
    }
    else if (text.indexOf("matikan lampu") >= 0) {
      digitalWrite(relay1, HIGH); digitalWrite(relay2, HIGH); digitalWrite(relay3, HIGH); digitalWrite(relay4, HIGH);
      bot.sendMessage(chat_id, "Lampu dimatikan (Notification: Device Inactive)", "");
    }
    else if (text.indexOf("temperatur") >= 0) {
      bot.sendMessage(chat_id, "Suhu: " + String(dht.readTemperature()) + " C", "");
    }
    else if (text.indexOf("kelembapan") >= 0) {
      bot.sendMessage(chat_id, "Kelembapan: " + String(dht.readHumidity()) + " %", "");
    }
    else if (text.indexOf("variasi 1") >= 0) {
      v1_active = true; v2_active = false;
      bot.sendMessage(chat_id, "Variasi 1 Aktif", "");
    }
    else if (text.indexOf("variasi 2") >= 0) {
      v2_active = true; v1_active = false;
      bot.sendMessage(chat_id, "Variasi 2 Aktif", "");
    }
    else if (text == "/state") {
      String msg = "Relays: " + String(digitalRead(relay1)==LOW?"1 ON ":"1 OFF ") + String(digitalRead(relay2)==LOW?"2 ON ":"2 OFF ");
      bot.sendMessage(chat_id, msg, "");
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(relay1, OUTPUT); pinMode(relay2, OUTPUT); pinMode(relay3, OUTPUT); pinMode(relay4, OUTPUT);
  digitalWrite(relay1, HIGH); digitalWrite(relay2, HIGH); digitalWrite(relay3, HIGH); digitalWrite(relay4, HIGH);
  
  dht.begin();
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  
  // Telegram SSL cert
  #ifdef ESP32
    client.setCACert(TELEGRAM_CERTIFICATE_ROOT);
  #endif
}

void loop() {
  if (millis() > lastTimeBotRan + botRequestDelay) {
    int numNewMessages = bot.getUpdates(bot.last_message_received + 1);
    while (numNewMessages) {
      handleNewMessages(numNewMessages);
      numNewMessages = bot.getUpdates(bot.last_message_received + 1);
    }
    lastTimeBotRan = millis();
  }

  if (millis() > lastTimeSyncRan + syncDelay) {
    syncWithWeb();
    lastTimeSyncRan = millis();
  }

  handleVariations();
}

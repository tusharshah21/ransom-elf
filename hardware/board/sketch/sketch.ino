// RANSOM ELF, the body: shows what python/main.py sends and reports the button. It decides nothing.
// Based on the sketch in Tushar Shah's Nishi Daak (github.com/tusharshah21/Nishi-Daak): the matrix setup, the red LED helper, provide_safe and the library list. The draw() call follows Arduino's own example 02-led-matrix-frame.
// NOT YET RUN on a real board.

#include <Arduino_RouterBridge.h>
#include <Arduino_LED_Matrix.h>
#include <vector>

const int LED_PIN = 5, BUTTON_PIN = 2;  // LED: D5, 330 ohm, LED, GND. Button: D2 to GND.
const int COLS = 13, PIXELS = 8 * COLS;
const unsigned long SILENT_MS = 5000;   // Python sends at least once a second

// The red part of RGB LED 3 copies the outside LED, so it works with no wiring. It is on when the pin is LOW.
#if defined(LED3_R)
#define NIBS_LED LED3_R
#elif defined(LED_BUILTIN)
#define NIBS_LED LED_BUILTIN
#endif

Arduino_LED_Matrix matrix;
uint8_t frame[PIXELS];
unsigned long heard = 0;
int presses = 0;

void redLed(bool on) {
  digitalWrite(LED_PIN, on ? HIGH : LOW);
#ifdef NIBS_LED
  digitalWrite(NIBS_LED, on ? LOW : HIGH);
#endif
}

// 104 brightness values from 0 to 7, row by row, then 1 or 0 for the red LED.
void draw(std::vector<uint8_t> f) {
  if (f.size() != PIXELS + 1) return;
  memcpy(frame, f.data(), PIXELS);
  redLed(f[PIXELS]);
  heard = millis();
}

void setup() {
  matrix.begin();
  matrix.setGrayscaleBits(3);
  matrix.clear();
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
#ifdef NIBS_LED
  pinMode(NIBS_LED, OUTPUT);
#endif
  redLed(false);
  Bridge.begin();
  Bridge.provide_safe("draw", draw);  // runs in the loop thread, so it never races the drawing
}

void loop() {
  static unsigned long lastDraw = 0, lastPress = 0;
  unsigned long now = millis();
  if (now - lastDraw >= 20) {
    lastDraw = now;
    if (now - heard > SILENT_MS) {  // Python has stopped: a dim cross, never an old picture
      memset(frame, 0, sizeof frame);
      for (int r = 0; r < 7; r++) frame[r * COLS + 3 + r] = frame[r * COLS + 9 - r] = 2;
      redLed(false);
    }
    matrix.draw(frame);
  }
  if (digitalRead(BUTTON_PIN) == LOW && now - lastPress >= 100) {  // ten reports a second while it is held; Python counts them
    lastPress = now;
    Bridge.notify("pressed", ++presses);
  }
}

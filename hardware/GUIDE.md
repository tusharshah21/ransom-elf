# NIBS on your desk: one page for the morning

**Nothing here has run on the real board.** The simulator runs the real board program (Python) and the real relay. The sketch has not even been compiled. The live ELF does not have the route the board needs until you approve step 0.

He follows a pretend demo session in one open browser tab. He never sees a real contract, and he never talks to VAULT.

## Try it now, without a board

```powershell
cd C:\open\ransom-elf
node hardware/sim.mjs
```

Open http://127.0.0.1:5304. It needs Python. Pictures are in [pictures](pictures).

## Parts and wiring (unplug the board first)

UNO Q, one red LED, one 330 ohm resistor, one push button, four wires. Pins are 3.3 V and typically limited to 20 mA; this LED takes about 4 mA.

| From | Through | To |
| - | - | - |
| D5 | 330 ohm resistor, then the LED (long leg towards D5) | GND |
| D2 | push button | GND |

No parts at hand? The small red LED on the board copies the outside one. For the button, touch a wire from D2 to GND for a second.

## Steps

0. **Approve the route (one decision).** ELF is public, so I did not open anything. `hardware/live.patch` holds every line that would change: it moves the relay to `elf/relay.ts` and the page part to `web/src/board.ts`, and adds one import, one line and one route to `elf/server.ts`, about ten lines to `web/src/main.ts` and one sentence to `CLAUDE.md`. Then test and deploy as usual.

   ```powershell
   cd C:\open\ransom-elf
   git apply --check hardware/live.patch
   git apply hardware/live.patch
   npx tsc; npm test
   ```

1. Connect the board by USB, open Arduino App Lab, and wait for the board's logo to finish (20 to 30 seconds). It must be on Wi-Fi.
2. Create a new app called Ransom Elf. Copy in the contents of `hardware/board/python/main.py`, `hardware/board/sketch/sketch.ino` and `hardware/board/sketch/sketch.yaml`. No bricks are needed.
3. Open https://ransom-elf-caoge.sprites.app/?board on the laptop. A code of eight characters appears at the top left. Keep that tab open and in front.
4. In `main.py`, put the code between the quotes of `CODE = ""` and press Run. He says ASKING, then opens his eyes.
5. Hold the button for one second to end the demo. He says ENDING, then ASKED, and ENDED once the page has really ended it. In normal mode that can take up to ten minutes; while filming, about ten seconds.

A code dies 12 minutes after its tab closes, or after three hours. Then he says NO DEMO and stops asking. Open the page again, change the code, press Run.

## Filming

Open `/?board=film` instead of `/?board`, then pair as above. Checks are 5 seconds apart for the first ten minutes, then drop back to five minutes by themselves. For another ten minutes, reload the page and use the new code. Do not show the code on camera: until it expires, anybody who has it could change the pretend numbers or end your demo.

Why five minutes normally: ELF sleeps after 30 seconds without a visitor. The page and the board each call every five minutes, so at worst they keep it awake about a fifth of the time. Filming keeps it awake all the time.

## What he shows

| He shows | It means |
| - | - |
| Open eyes, glare, sideways look | A fresh demo session. One threat or the day count follows a new answer, at most every 25 seconds |
| Dim, calm eyes, no words, no red light | The page gave its serious reply. He stays quiet until you pair again |
| Red light | Flashes faster at 6 hours, 1 hour, 10 minutes and 1 minute before midnight. Never above 3 flashes a second |
| OLD NEWS | The last news is over 11 minutes old, or midnight passed and the page has not said what happened |
| NO ANSWER | ELF did not answer or refused. He tries again after 30 seconds, three times, then every five minutes |
| NO CODE, NO DEMO | No code typed in, or the code has expired |
| NOT SENT | The button could not reach ELF. Use QUIT on the page |
| Dim cross | The Python program has stopped |

## Nothing happens? Look here first

1. Only a dim cross: read the Python tab in App Lab. Press Run again.
2. `MsgPack.h: No such file` when compiling: the library list in `sketch.yaml` did not get copied.
3. NO ANSWER: does the board have internet? He also says this while the route from step 0 is not live.
4. Letters smear or crawl: change `SCROLL` near the top of `main.py`.
5. Outside LED dark but the small one flashes: turn the LED round.

## Not tested

The sketch on a board or in a compiler. Frames over the Bridge at up to 25 a second. Brightness and readability of the real lights (they are blue, and brighter than a screen). The wiring. The button's bounce. HTTPS from the board to the live ELF.

## Checked in official sources, and guessed

- Checked: the matrix is [8 by 13, blue, run by the microcontroller; pins are 3.3 V; D3 must never see 5 V](https://docs.arduino.cc/resources/datasheets/ABX00162-ABX00173-datasheet.pdf). [About 20 mA a pin](https://store.arduino.cc/products/uno-q). [Sending a frame as bytes to `draw`](https://github.com/arduino/app-bricks-examples/tree/main/core-and-foundational/02-led-matrix/02-led-matrix-frame). [`notify` from sketch to Python](https://github.com/arduino/app-bricks-examples/tree/main/core-and-foundational/03-bridge-basics/02-send-data-to-python). [`provide_safe`](https://github.com/arduino-libraries/Arduino_RouterBridge). [`App.run(user_loop=...)`](https://github.com/arduino/app-bricks-py/blob/main/src/arduino/app_utils/app.py). [The pull-up for the button](https://github.com/arduino/ArduinoCore-zephyr/blob/main/cores/arduino/wiring_digital.cpp).
- Guessed: that `Bridge.notify` from Python works with `draw` as well as Arduino's `Bridge.call` does, that this frame rate is comfortable, and that the App Lab menus are as described above (I could not read those help pages).

## Credit

The letters, the matrix setup, the red LED helper and the library list come from your own [Nishi Daak](https://github.com/tusharshah21/Nishi-Daak), which ran on this board. That repository has no licence file, so only you can allow others to reuse those parts. The `draw` call follows Arduino's example (MPL-2.0); its idea is used, not its file.

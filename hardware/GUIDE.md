# NIBS on your desk: one page for the morning

**Nothing here has run on the real board.** The real board program (Python) has followed a real browser session on a computer. The sketch has not even been compiled. The website has nothing to do with any of this: everything runs on your own computer.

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

1. Start the desk session on your computer. It prints the address the board needs. If Windows asks, allow Node.js on private networks only.

   ```powershell
   cd C:\open\ransom-elf
   npm run build
   node hardware/desk.mjs
   ```

2. Connect the board by USB, open Arduino App Lab, and wait for the board's logo to finish (20 to 30 seconds). It must be on the same Wi-Fi as your computer.
3. Create a new app called Ransom Elf. Copy in the contents of `hardware/board/python/main.py`, `hardware/board/sketch/sketch.ino` and `hardware/board/sketch/sketch.yaml`. No bricks are needed.
4. Open http://127.0.0.1:5305 on the computer. A code of eight characters appears at the top left. Keep that tab open and in front. This session uses his scripted answers, and the label says so.
5. In `main.py`, put the code between the quotes of `CODE = ""` and the address from step 1 between the quotes of `ELF = ""`. Press Run. He says ASKING, then opens his eyes.
6. Hold the button for one second to end the demo. He says ENDING, then ASKED, and ENDED once the page has really ended it. In normal mode that can take up to ten minutes; while filming, about ten seconds.
7. When you have finished, press Ctrl+C in the PowerShell window. Nothing keeps running.

A code dies 12 minutes after its tab closes, or after three hours. Then he says NO DEMO and stops asking. Open the page again, change the code, press Run.

## Filming

Start it with `node hardware/desk.mjs film`, then pair as above. Checks are 5 seconds apart for the first ten minutes, then drop back to five minutes by themselves. For another ten minutes, reload the page and use the new code. Other people on the same Wi-Fi can reach only the two questions the board asks, and only with the code, so keep the code off camera.

## What he shows

| He shows | It means |
| - | - |
| Open eyes, glare, sideways look | A fresh demo session. One threat or the day count follows a new answer, at most every 25 seconds |
| Dim, calm eyes, no words, no red light | The page gave its serious reply. He stays quiet until you pair again |
| Red light | Flashes faster at 6 hours, 1 hour, 10 minutes and 1 minute before midnight. Never above 3 flashes a second |
| OLD NEWS | The last news is over 11 minutes old, or midnight passed and the page has not said what happened |
| NO ANSWER | Your computer did not answer or refused. He tries again after 30 seconds, three times, then every five minutes |
| NO CODE, NO DEMO | No code typed in, or the code has expired |
| NOT SENT | The button could not reach your computer. Use QUIT on the page |
| Dim cross | The Python program has stopped |

## Nothing happens? Look here first

1. Only a dim cross: read the Python tab in App Lab. Press Run again.
2. `MsgPack.h: No such file` when compiling: the library list in `sketch.yaml` did not get copied.
3. NO ANSWER: is `node hardware/desk.mjs` still running, is the board on the same Wi-Fi, is the address in `ELF` right, and did Windows allow Node.js on this network? Some office networks do not let devices talk to each other: use a phone hotspot.
4. Letters smear or crawl: change `SCROLL` near the top of `main.py`.
5. Outside LED dark but the small one flashes: turn the LED round.

## Not tested

The sketch on a board or in a compiler. Frames over the Bridge at up to 25 a second. Brightness and readability of the real lights (they are blue, and brighter than a screen). The wiring. The button's bounce. The way from the board to your computer over Wi-Fi.

## Checked in official sources, and guessed

- Checked: the matrix is [8 by 13, blue, run by the microcontroller; pins are 3.3 V; D3 must never see 5 V](https://docs.arduino.cc/resources/datasheets/ABX00162-ABX00173-datasheet.pdf). [About 20 mA a pin](https://store.arduino.cc/products/uno-q). [Sending a frame as bytes to `draw`](https://github.com/arduino/app-bricks-examples/tree/main/core-and-foundational/02-led-matrix/02-led-matrix-frame). [`notify` from sketch to Python](https://github.com/arduino/app-bricks-examples/tree/main/core-and-foundational/03-bridge-basics/02-send-data-to-python). [`provide_safe`](https://github.com/arduino-libraries/Arduino_RouterBridge). [`App.run(user_loop=...)`](https://github.com/arduino/app-bricks-py/blob/main/src/arduino/app_utils/app.py). [The pull-up for the button](https://github.com/arduino/ArduinoCore-zephyr/blob/main/cores/arduino/wiring_digital.cpp).
- Guessed: that `Bridge.notify` from Python works with `draw` as well as Arduino's `Bridge.call` does, that this frame rate is comfortable, and that the App Lab menus are as described above (I could not read those help pages).

## Credit

The letters, the matrix setup, the red LED helper and the library list come from your own [Nishi Daak](https://github.com/tusharshah21/Nishi-Daak), which ran on this board. That repository has no licence file, so only you can allow others to reuse those parts. The `draw` call follows Arduino's example (MPL-2.0); its idea is used, not its file.

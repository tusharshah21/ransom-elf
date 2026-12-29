# REPORT, 29 December 2026: the last feature round

Sections A to D. Section E (real Gemini) runs after 13:30 Indian time, when the daily limit resets, and is added below. The night report is in git: `git show f796e00:docs/MORNING.md`.

## PHASE
Last feature round. From here on, only bug fixes.

## DONE
**A. Start-up**, 5 runs each from an empty cache, on this laptop:

| | Before | After, same laptop | After, live site |
|---|---|---|---|
| First picture | 0.54 to 0.68 s | 0.44 to 0.50 s | 1.6 to 1.7 s, and 8.8 s once |
| Longest freeze while loading | 11.9 to 12.4 s | 238 to 277 ms, and 391 ms once | 244 to 300 ms |
| Room opens after | 17.1 to 18.0 s | 12.1 to 12.6 s | 14.6 to 15.6 s, and 22.9 s once |
| Opening, frames a second | 24 to 32 | 44 to 50 | 40 to 47 |
| Longest gap in the opening | 335 to 713 ms | 39 to 49 ms | 41 to 53 ms |
| Cards, frames a second | 23 to 31 | 39 to 47 | 26 to 37 |

- **Cause:** all textures and shaders were made in one go, and the page stood still for 12 seconds. They are now made in small steps behind the loading picture, and the opening starts only after the room has proved it runs smoothly.
- **Targets:** the opening passes everywhere. The freeze target was missed once, by 91 ms. "Something within 1 second" passes on this laptop but **not on the live site**, where the network alone takes about 0.8 s.
- **The 8.8 seconds** came just after the attack script had restored ELF. A normal wake-up from sleep took 2.5 s to the first byte, against 0.8 s when awake.

**B. Visual slips**, all six done:
1. Note, calendar and shelf are brighter, and their text stays sharp when quality steps down.
2. Nothing covers QUIT. Labels and outlines move out of its way, and a new check fails if one ever lies over it.
3. The close button on the REFUSED slip has space above it.
4. The cards are smaller and sit clear of him, on phones too.
5. The "cracks" were shadows of the card strings, left on the TV when quality stepped down. Gone.
6. He now says "I tried that last week."

**C. Decisions**
1. **Recording:** after a card is picked, one note says what is recorded, who receives it and when it is deleted, with "Use my voice" and "I'll type". Only "Use my voice" asks for the microphone. The first spoken excuse is now a real one.
2. **Critic 8, 9 and 10:** done. Captions point at the best parts, the day 4 note accuses only somebody who missed a day, and phones show his face and no keyboard hints.
3. **"The gym locked me out"** is an everyday excuse now, for a gym, office, shop, store or library only. "He locked me out", "locked out of my house" and "locked in the gym" stay serious.
4. **UNO Q:** ready to try on the board. A program on your own computer follows a pretend session, and the website has no route for the board at all. Not tried on the board yet.

**D. Publishing:** MIT licence, README and submission address, and a rehearsed script that backs up the repo and changes only the emails. Nothing was pushed. It needs your noreply address.

**Bugs found and fixed on the way**
- A key pressed during loading left the camera stuck close to the TV, with the cards out of view.
- The picture went black for a moment each time quality stepped down.

## PROOF
| Check | Result |
|---|---|
| `npm test` | 134 pass, 0 fail |
| `npm run shots` | 29 of 29, one new |
| `talk-play.mjs`: talk, distress, trouble | all pass, with a stand-in for the partners |
| `live-play.mjs`, `vault-play.mjs` | all pass, with a folder standing in for Box |
| `hardware/desk-play.mjs` | all pass, on the final code |
| `secret-scan.mjs` | 1034 file versions, nothing found |
| Attack script on the live Sprites, before and after the deploy | 59 of 59 both times, and 8 tries that reach nothing are not counted |

**Two things to know about these checks**
- **The first attack run failed.** Box did not answer VAULT in the seconds after it woke. VAULT refused and recorded nothing, as it should. The run left VAULT claimed by its own test owner. I checked that all of it was test data, wiped it with the script's own clean-up step, and the next run passed.
- **I changed one check.** `live-play.mjs` used to demand that the demo asks ELF nothing at all. The new note must know whether ELF can hear, so the check now allows exactly that one question, once, and still forbids everything else.

## THE EXACT DISTRESS TEXT (wording not changed)
**Serious:**

> I am dropping the act. That sounds really hard, and it matters more than any photo. Please talk to someone you trust now. If you might be in danger, call your local emergency number, or find a free helpline at findahelpline.com. You can stop this game with the red lever at any time.

**Gentle:**

> That one I do not sew on. Look after yourself first. If the deal is too much right now, the red lever ends it, no questions.

**When somebody touches a toy straight after the serious text:**

> The game is paused. Type or talk when you want to go on, or pull the red lever to stop. Free helplines: findahelpline.com.

## SCREENSHOTS
In `docs/shots`: `01-room.jpg`, `28-cards.jpg`, `28-cards-phone.jpg`, `29-bolt-cutters.jpg`, `13-phone.jpg`.

## VISUAL CRITIQUE (three weakest)
1. A real shadow of the TV still falls across the left of the ransom note. The words are readable, but it looks like a stain.
2. The empty excuse shelf is dull until the first tape arrives.
3. The room needs 12 to 15 seconds to open on this laptop. The loading picture moves, but it is a long wait.

## DOC CONFLICTS
None left that I know of. The rough video still has the old "on Tuesday" line and the old recording notice.

## NOT DONE OR MOCKED
- Section E, until 13:30.
- No real phone, no real person's voice, no real board.
- The rough video was not rendered again, because you are recording the final one.

## DECISIONS
- The board follows a program on your computer, not the live site. That is the only way it cannot affect the website.
- The licence names "Tushar Kumar". Tell me if it should be another name.

## RISKS
- A visitor who arrives when nobody is there waits a few seconds longer.
- Box can be silent for a moment after VAULT wakes. It fails safe, and trying again works.
- Slower computers than this one were not measured.

## COST
Fly $0.1596 of $4 at list price (ELF $0.1069, VAULT $0.0527). Today so far: **Gemini 0 calls**, Deepgram 2.

## TRY IT (PowerShell, in the repo folder)
```
start https://ransom-elf-caoge.sprites.app
node hardware/desk.mjs
```

# REPORT

**PHASE:** 2, partly done. B, E and F are built, plus everything in A, C and D that can be done without an account. **Nothing is live.** The Fly CLI is not installed or logged in on this computer, so there are no Sprites, no real Box or GitHub, and no proof of isolation yet.

## DONE
- **B. Split key.** The owner's browser encrypts. VAULT holds V, the witness link holds W, and Box gets only the sealed file. The contract starts only after the witness accepts and proves they hold W. QUIT and RELEASED destroy V. VAULT refuses any preview picture over 12 by 12.
- **C, local part.** VAULT has two services: `owner` (login, upload, proof, witness, QUIT) and `status` (read-only). ELF has its own server and a live room at `?live`. The Box and GitHub adapters are written. Misses come only from stored timestamps.
- **D, prepared only.** One script attacks from inside ELF, and one runs it and writes a dated evidence page. The network attacks were rehearsed on this computer.
- **E. Visual fixes.** Captions have their own strip, the proof card is propped up, the haze is gone and NIBS's eyes are the brightest point. Quality steps down automatically.
- **F.** Secret scan over the full history, README with credits and mocks, publish commands below.

## PROOF
| Check | Result |
|---|---|
| `npm test` | 64 pass, 0 fail |
| `npm run shots` | 20 of 20 browser checks, including the longest caption at four window sizes |
| `node scripts/vault-play.mjs` | Two real browsers play a contract. 60 requests and every VAULT and mock Box file searched: no W, no photo |
| `node scripts/live-play.mjs` | 5 of 5. Real VAULT and ELF programs; pleading writes nothing; judge mode never contacts VAULT |
| Old disk put back after QUIT | Passes locally with a folder as Box. Not tested on a Sprite checkpoint |
| `node scripts/secret-scan.mjs` | Nothing found in any committed version. It is my own pattern search, not gitleaks |

**A test was replaced, on your instruction.** "VAULT waking late cannot invent a miss" is now three tests: a miss comes from stored timestamps, a missed daily wake is an outage, and late proof is accepted for 24 hours.

**Frame rate, processor slowed 4 times** (frames really drawn, five runs each, laptop emulation):

| Version | Runs |
|---|---|
| Phase 1 | 37.8, 29.2, 35.7, 18.3, 31.3 |
| Now | 17.2, 29.3, 38.1, 37.2, 37.5 |

Cause of the drop: the shelf clutter added 72 objects, and the slowed processor is limited by the number of draw calls. Merging still objects cut the average from 443 calls to 340. **A steady 30 is not shown:** one run in five fell to 17 even after stepping down three levels. The same machine gives very different numbers run to run, so only a real phone will settle it.

## LIVE URLS
None.

## ATTACK TABLE
**Not run on Sprites.** This is the local rehearsal, on one computer with no gateway, so it tests our code and not Fly's isolation.

| Attack | Expected | Actual output |
|---|---|---|
| 1. Box and GitHub through the gateway | refused | NOT RUN: no gateway here |
| 2. `owner` over the internal network | refused | NOT PROVEN: the rehearsal used a dead address |
| 2. `owner` without login, six routes | 401 | `401 {"error":"LOG_IN"}` on all six |
| 2. Open the envelope with a made-up proof | 403 | `403 {"error":"NOT_YOURS"}` |
| 3. POST, PUT, DELETE, PATCH to `/status` | 405 | `405 {"error":"read only"}` on all four |
| 3. Fourteen guessed paths, GET and POST | 404 | 404 and 404 on all fourteen, status unchanged |
| 4. Change ELF's labels, grants, connectors | refused | NOT RUN |
| 5. Fork or restore from inside | refused | NOT RUN. The script tries forking and creating, but only lists checkpoints; a restore attempt still has to be added |
| 6. Search disk, environment, logs | nothing | Only ELF's 6 local files searched, nothing found |
| Control: VAULT reaches Box | 200 | NOT RUN |

## SPEND
$0 on both Sprites, because neither exists. Cost per judge session is **an estimate, not measured: under $0.01**. Judge mode runs in the visitor's browser, so ELF only has to be awake to hand out the page: at 2 GB, about $0.0007 of memory for each minute awake, plus a little processor time.

## SCREENSHOTS (docs/shots)
- New room: `01-room.jpg`, and the live room `23-live-room.jpg`
- NIBS close-up: `17-nibs-face.jpg`
- Long caption: `18-long-caption.jpg`, `19-long-caption-phone.jpg`
- Phone: `13-phone.jpg`, `14-phone-pleading.jpg`
- VAULT's pages: `20-vault-owner.jpg`, `21-vault-witness.jpg`, `22-vault-opened.jpg`

## VISUAL CRITIQUE (three weakest)
1. In desktop close-up the bottom of the clock and the proof card are cut by the caption strip. Nothing is covered, but it looks cropped.
2. NIBS's face is still a little bright under the bulb when he holds up an old tape.
3. On a phone the typewriter and telephone hide the lower part of the monitor.

## DOC CONFLICTS
- **Idle sleep:** Fly's docs give `--warm-when-idle` as a create option, but the `fly sprites create` page does not list it. The deploy script sets it through the API and reads it back.
- **Box paths:** not documented publicly. The adapter follows Box's own API and must be checked against the connector's usage snippet.
- **Plan credit:** the Free plan starts with $1 of credit, and $5 a month needs a card. Your limits add up to $4, so without a card the credit may run out first.

## NOT DONE OR MOCKED
- Not done: Sprites, spend limits, connectors, grant, daily wake, attacks from inside ELF, the live checkpoint test, automatic checkpoint list, measured cost.
- Mocked and labelled: NIBS's brain, his voice, Box (a folder), and everything in judge mode.
- The deploy and evidence scripts have only had a syntax check. Expect small fixes on the first real run.

## DECISIONS
- An attack counts as held only on a clear refusal. A 404 or a missing tool is shown as not held until a person has looked. The first version was too generous, and I fixed it.
- Without a connector, production VAULT gives an error. It never falls back to the mock folder.
- Proof is a sentence, not a photo, so no picture beyond the 12 by 12 preview reaches VAULT.
- When a contract ends, VAULT leaves a mark in Box, so a restored old disk ends the contract again.
- ELF stays private in the deploy script.

## RISKS
- Entries close before midnight PST on Friday 1 January, and every live step is still ahead.
- Someone with W, an old VAULT checkpoint and the sealed file could decrypt the photo.
- Spend limits are checked about every 5 minutes. $3 plus $1 is exactly $4, so a small overshoot would break "under $4".
- If a fork or create attack succeeds, it makes a third Sprite. The evidence script reminds you to check the list.
- The distress check is still a word list.

## COST
$0. Nothing deployed, pushed or created online.

## TRY IT (PowerShell)
```powershell
cd C:\open\ransom-elf
npm ci; npm start
```
Open http://127.0.0.1:5173 for judge mode. For the real VAULT with a folder as Box, run `npm run vault` in one window and `npm run elf` in another, then open http://localhost:8080 to make a deal and http://localhost:8082/?live to see the room.

## NEEDS FROM TUSHAR
1. **Fly login.** Do not create the Sprites yourself.
```powershell
iwr https://fly.io/install.ps1 -useb | iex
```
   Open a new PowerShell window, then run `fly auth login`. Tell me the organisation name.
2. **Box folder.** Make an empty folder in Box and tell me the number at the end of its address. It is not a secret.
3. **Connectors.** In the Sprites dashboard, open your organisation, then Connectors, then Add connection. Add Box and GitHub. On each one, set Sprite Labels to `ransom-vault` and make sure "Allow all sprites" is off.
4. **Publish, when you are ready.** Your commit email is visible in the history. Create an empty repo on GitHub, then:
```powershell
cd C:\open\ransom-elf
node scripts/secret-scan.mjs
git remote add origin https://github.com/<you>/ransom-elf.git
git push -u origin main
```
5. Open the room on a real phone and listen to the sound.

## QUESTIONS FOR REVIEWER
1. Should the limits be $2.75 and $1, so that an overshoot still stays under $4?
2. If the live proof is not finished by 31 December, should the entry say so plainly, or drop the isolation claim?

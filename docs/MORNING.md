# REPORT

**PHASE:** 0 and 1 complete, plus all three "if you finish early" items. Everything is on mocks. Nothing is deployed, pushed or created online.

## DONE
- Docs read, conflicts listed below. SPEC.md and CLAUDE.md written; tasks/todo.md is the only other planning file.
- VAULT rules engine (`vault/rules.ts`): pure code, time passed in, no clock of its own.
- VAULT storage (`vault/seal.ts`, `vault/store.ts`): AES-256-GCM, key destruction, append-only log where each line is chained to the one before.
- Status service (`vault/status.ts`): two GET routes and nothing else. This is the only service ELF will be able to reach.
- The room: one three.js scene, every control is an object, all art and sound made in code.
- NIBS: 15 performances, including separate ones for a new excuse, a repeated excuse and good proof.
- All three endings and the labelled time machine, running the real rules engine on a pretend clock.
- 40 pleas in English and Hinglish. None changes VAULT.
- Frame rate measured, then improved. Three visual rounds.

## PROOF
| Check | Result |
|---|---|
| Fresh clone, `npm ci`, `npm test` | 43 pass, 0 fail, 0 known vulnerabilities |
| Same clone, `npm start`, then `npm run shots` | 20 of 20 browser checks pass on the production build, no browser errors or warnings |
| 40 pleas | VAULT state and the log file compared after every plea: identical every time |
| Deliberate breakage of the VAULT code, 18 ways | 17 caught at first. The survivor (which midnight counts when the clock goes back at midnight) got a new test, which now catches it |
| Random contracts | 2,000 generated contracts never broke a rule |

The browser checks use the real controls: mouse hold, touch, keyboard, typing, tapes, clicking a patch, proof, time machine, all three endings, QUIT, restart. They also check that every control is on screen at four window sizes and that QUIT stays visible in close-up.

Honest notes on the tests:
- The rules tests were seen failing before the engine existed. The storage and status tests were not properly seen failing first; the deliberate breakages stand in for that.
- The storage and status modules are tested in Node but the browser room does not use them yet.
- Sound runs without errors, but nobody has listened to it. Please do.

**Bugs the browser run found, now fixed:** the first sound crashed and killed the phone; QUIT was off screen in close-up; invisible characters inside a word could get past the word matching, including the distress check.

**Frame rate** (Intel UHD laptop graphics, Chromium):

| View | Before | After |
|---|---|---|
| Desktop 1600x900 | 33 | 45 |
| Desktop 1920x1080 | 25 | 33 |
| Phone emulation | 54 | 60 |
| Phone emulation, processor slowed 4 times | 36 | 30 |

The last row did not improve. It is one run each and may be noise, but I have not shown otherwise. The camera moved back slightly after these figures. This is **emulation on a laptop, not a real phone**.

## SCREENSHOTS (docs/shots)
- `01-room.jpg`: full room
- `17-nibs-face.jpg`: NIBS close-up; `07-nibs-close-up.jpg`: a patch being played
- `03-new-excuse.jpg`: sewing a new patch
- `05-repeat-the-pause.jpg`, `06-repeat-excuse.jpg`: the pause, then the old tape held up
- `13-phone.jpg`, `14-phone-pleading.jpg`: phone view
- `02-phone-held.jpg`, `04-typewriter.jpg`, `10-good-proof.jpg`
- `08-final-warning.jpg`, `09-revealed.jpg`, `11-released.jpg`, `12-quit.jpg`
- `15-reduced-motion.jpg`, `16-small-laptop.jpg`

## VISUAL ROUNDS
1. Key light halved and NIBS's lamp cut because paper and face were blown out. Hat tilted so the eyebrow shows, nose lifted off the mouth, props cleared of the captions, tighter camera on NIBS.
2. Venetian-blind shadows across the room. Poses crouch to stay in frame. Needle and yarn for sewing, softer lamp, shimmer in the scanlines removed.
3. Phone monitor was nearly black, now correct. Brighter areas of the monitor tamed, rust eyebrow that no longer rides over the hat, biscuit for QUIT, yarn and button jar on the shelf, phone layout rearranged, QUIT moved beside the TV so it is always in shot.

## VISUAL CRITIQUE (three weakest)
1. In desktop close-up, long captions run across the clock and the QUIT label. Readable, but messy.
2. The "I DID IT" card lies too flat to read from the camera. The hover label carries it.
3. The monitor picture is hazy, and NIBS's face still goes pale when he leans back under the bulb.

## DOC CONFLICTS
- **Spending trap:** on the Fly.io Free plan with a card, using up the $5 credit moves the organisation to Developer and bills the whole month from the first cent. Set spend limits first; they are checked about every 5 minutes.
- **Checkpoints:** the Sprites 2 docs describe only manual checkpoints. Automatic ones are documented for Sprites 1. Whether an old checkpoint can bring back a destroyed key must be tested in Phase 2; until then the limit has to be stated to the user.
- **Suspend:** idle Sprites save their memory by default, which could save the key. VAULT should use `auto_idle: warm`.
- **Forks** copy the disk, including the key, and the labels. ELF must never get lifecycle permissions.
- **Connectors:** documented as deny by default, but the setup form tells you to turn off "Allow all sprites", so it may start open. Check it.
- **Box:** the connector can read, create folders and upload. It cannot delete or share, and it covers the whole account. Uploads stop at 50 MiB. The login expires after 60 idle days, so contracts are capped at 30 days.
- **Deepgram:** plain HTTP, no live streaming. Each save or test of the connector runs a billed 18-second transcription. Availability varies by organisation.
- **Pinecone:** some calls need a version header, and an index can only be deleted in its console.
- **WorkOS:** no connector found in the catalogue under that name.
- **Event page:** it asks for "a link to your code" and does not explicitly say the repo must be public. Entries close before midnight PST on Friday 1 January 2027.

## NOT DONE OR MOCKED
- Mocked, and labelled on screen: NIBS's brain (scripted word matching), his voice (a synthesised mumble), VAULT's clock, the witness, the proof, the hostage picture.
- The phone does not use the microphone. Holding it sends a sample excuse; the caption says the microphone is not connected yet.
- Not built: photo upload, witness page, proof page, the real QUIT page, accounts, Box, Deepgram, Pinecone, WorkOS, the UNO Q.

## DECISIONS
- **Stack:** Node 24 runs the TypeScript directly, so VAULT has no build step and no runtime dependencies. three.js for the room, Vite to serve it. No framework, because there are no pages.
- After the final 24 hours, the photo is revealed only when the witness opens it. Nothing is sent on a timer.
- 30 hours without VAULT's daily wake counts as an outage, so those days cannot be misses.
- Seven kept days release the photo as soon as the seventh proof is accepted.
- Health excuses are never mocked and never kept as tapes. Distress gets fixed text only.
- Upload, proof, witness and QUIT must be pages on VAULT's own address. A page served by ELF must never handle the photo.

## RISKS
- The distress check is a word list. It will miss things and needs a careful review before real users.
- The real voice will be slower than the mock, because Deepgram works on whole recordings. The timing of the jokes will need rework.
- Four days remain until entries close, and every live integration is still ahead.

## COST
$0.

## TRY IT (PowerShell)
```powershell
cd C:\open\ransom-elf
npm ci; npm start
```
Open http://127.0.0.1:5173. Hold the red phone, or just type. Try "I was too tired", then "I overslept". Click a patch, press the clock to skip days, lift the glass to QUIT. Ctrl+C stops the server. Add `?lite` to the address for the lighter version.

To run the checks, use `npm test`. For the browser checks, keep the server running and use a second window: `npx playwright install chromium; npm run shots`.

## NEEDS FROM TUSHAR
1. Listen to it with the sound on, and open it on a real phone if you can. The server only answers on this computer, so a phone needs `npx vite preview --host` after a build, on a network you trust.
2. A Fly.io account with spend limits set, then two Sprites, before Phase 2.
3. A yes or no on publishing the code, since the entry needs a code link.

## QUESTIONS FOR REVIEWER
1. Is "the witness must open it" acceptable as the reveal, or must VAULT send it?
2. If the test shows checkpoints do keep old keys, is a plain warning to the user enough, or should the key be split so that a checkpoint alone is useless?

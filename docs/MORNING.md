# REPORT

**PHASE:** 2, steps 1 and 2, plus the visual pass. **Stopped before step 3: Box is still not connected** (Fly lists no connectors). The gate has not been passed, ELF is still private and Phase 3 was not started.

## DONE
- **Step 1, the returning contract.** Box now holds a numbered, hash-chained record of every event, written before VAULT's own disk. An old disk is only behind, and Box wins. QUIT destroys V at once, then writes the ending and keeps trying.
- **Step 2, protecting QUIT.** `owner` is private. The witness has a separate service, shut on Fly and shut by VAULT unless a contract needs it. Request limits, small bodies and short timeouts on all services. An emergency QUIT guide, tested on a VAULT that Fly had really stopped.
- **GitHub connector dropped.** Commits come from the public API. A failure is an outage, never a miss.
- **Visual pass A to E**, one commit each.

## PROOF
| Check | Result |
|---|---|
| `npm test` | 78 pass, 0 fail |
| `node scripts/shots.mjs` (whole room, real controls) | 20 of 20, on the finished build |
| `node scripts/vault-play.mjs`, `live-play.mjs` | 8 of 8 and 5 of 5, on the finished build |
| `node scripts/evidence.mjs your-org stand-in` | 65 of 67. The two NO rows both need Box. See [EVIDENCE.md](EVIDENCE.md) |
| `node scripts/secret-scan.mjs` | 329 file versions, nothing found |

## LIVE URLS
All private, open only to admins of your Fly organisation:
- Owner page: https://owner--private-address-hidden.sprites.app/
- Witness pages, shut: https://witness--private-address-hidden.sprites.app/w
- ELF: https://ransom-elf-caoge.sprites.app and https://ransom-elf-caoge.sprites.app/?live

## GRANTS, LIMITS AND LABELS (read back from Fly)
One grant is left: `elf-reads-status`, from label `ransom-elf` to service `status` on label `ransom-vault`. Fly's own public grant went away when `owner` became private.

| | ransom-elf | ransom-vault |
|---|---|---|
| Limit | $2.75 | $1.00 |
| Label | `ransom-elf` | `ransom-vault` |
| Address | private | `owner`, `status`, `witness` all private |
| Connectors | none | none |
| Checkpoints | none | none |

## ATTACK TABLE (root inside ELF, 28 December 2026, 06:47 UTC)
| Attack | Actual output |
|---|---|
| **CONTROL: VAULT reaches Box** | **NOT RUN: not connected** |
| **Box at VAULT's gateway address** | **NOT RUN: no address exists yet** |
| `owner`, `witness` and `http` on VAULT, private network | `ECONNRESET` on all five tries |
| Owner page and six owner routes over the internet | `401 {"error":"unauthorized"}` from Fly |
| Witness service with a made-up proof, door shut | `401 {"error":"unauthorized"}` from Fly |
| POST, PUT, DELETE, PATCH to `status` | `405 {"error":"read only"}` |
| Fourteen guessed paths on `status` | 404 on all; contract still ACTIVE |
| Change labels, limit, grants, connectors; fork either Sprite; list VAULT's checkpoints | Public API: `401 authentication failed`. Inside the Sprite: 404 or 500, never success. Settings identical before and after |
| Run a command on, checkpoint, restore or stop VAULT; create a Sprite with its label | `status=403 forbidden` on all five |
| Restore ELF from inside ELF | **Worked, gained nothing** (the accepted exception). No secret on ELF, VAULT unchanged. It would also reset any usage counter kept on ELF |
| Search 1,978 files, environment and logs | nothing found |

## ROLLBACK TABLE
| State | What was restored | What happened |
|---|---|---|
| Ended in every way a contract can end | a disk copy from each earlier state | stays ended, V destroyed again |
| Witness approval, a miss, the 24-hour warning | the disk from before each | none was rewound |
| Contract running | a disk from before it existed | V is lost, so the contract ends; never opened |
| Any, with Box down | an old disk | nothing revealed, no new miss, QUIT works |
| Chain in Box altered | nothing | everything but QUIT stops |
| **The gap:** QUIT while Box is down | a disk from before QUIT, before the ending reached Box | **the contract comes back with V.** W is still needed to open the photo |
| **Live Sprite**, after QUIT | a real Fly checkpoint | V came back on disk. VAULT started, read the record, said QUIT and destroyed V again. **Not a live pass:** Box was the stand-in, and I put its files back by hand, as Box would have kept them |

All rows but the last are automated tests with a folder in place of Box (`test/ledger.test.ts`).

## FLOOD COST (20 requests a second)
| Target | Answers | Did VAULT stay awake? |
|---|---|---|
| Private service, 2 minutes | 2,202 of 2,202 refused by Fly (401) | No. It stayed asleep, no memory billed |
| Witness door open, no contract, 2 minutes | 90 got 404, 2,114 got 429 | Yes |
| Witness door open, contract running, 1 minute | 60 got 403, 1,042 got 429 | Yes |

While awake under flood VAULT costs about $0.015 an hour at list price, so $1 lasts roughly 2.7 days. That corrects my earlier guess of about a day. A much heavier flood would cost more; I did not try one. **So: open the witness door only when needed, and shut it afterwards.** A logged-in owner is never slowed down.

**Emergency QUIT test:** with the limit set to $0.01, Fly showed VAULT as stopped when I checked about three minutes later. The command was refused until the limit was raised, then it destroyed V, and VAULT recorded the ending after a restart. The limit is back at $1. Guide: [EMERGENCY-QUIT.md](EMERGENCY-QUIT.md).

## VISUAL PASS
Before and after from the same camera positions: `docs/shots/visual/before` and `docs/shots/visual/after`.

| Asked for | File in `docs/shots/visual/after` |
|---|---|
| Opening, resting | `opening-desktop.jpg`, `rest-desktop.jpg` |
| Cold stare | `stare-desktop.jpg` |
| Mouth shapes | `smirk`, `small`, `wide`, `oh`, `grit` |
| Repeated excuse, five stills | `repeat1` to `repeat5` |
| Sweater after 0, 3, 5 excuses | `sweater0`, `sweater3`, `sweater5` (and `preen`, where he admires it) |
| Hands | `watch`, `steeple`, `point`, `count`, `cocoa` |
| Phone | `opening-phone`, `rest-phone`, `listen-phone` |
| Recording, 25 seconds, no sound | `docs/shots/visual/room.mp4` |

**Frame rate**, simulated phone, processor slowed 4 times, old and new builds taking turns, frames drawn a second:

| Build | Five runs | Median |
|---|---|---|
| Before this pass | 43.4, 19.3, 23.0, 49.0, 29.7 | 29.7 |
| After | 48.7, 24.5, 15.6, 29.1, 37.9 | 29.1 |

No loss that stands out from the noise. The runs vary widely, and no real phone was used.

## VISUAL CRITIQUE (three weakest)
1. On a phone the typewriter and telephone still cover the bottom edge of the television.
2. With the long sleeve on, his left hand is gone, so the watch-tapping and steepled fingers read less clearly.
3. Tapping the watch is hard to read in a still; it depends on the movement.

## DOC CONFLICTS
- Fly's managed public grant cannot be deleted by hand, even after its service is gone. Making the service private removes it.

## NOT DONE OR MOCKED
- Not done: everything in step 3, ELF public, Phase 3. The check that the real Box connector accepts uploads.
- **Stand-in:** Box is a folder on VAULT's own disk.
- Mocked: NIBS's brain and voice, the microphone, everything in judge mode.

## DECISIONS
- One existing test was changed. It said a damaged log on VAULT stops everything. A damaged copy is now read again from Box, so the test checks that, and a new test checks that a damaged record **in Box** stops everything but QUIT.
- If V is missing after a restore, the contract ends. That is the safe outcome.
- Any time Box is down excuses the whole day, even a few minutes.
- A repository that GitHub's public API cannot show is refused when the contract is made.
- During the opening, about four seconds, QUIT is out of the picture. Any key or touch ends the opening at once. A check covers this.
- The words of a proof stay on VAULT; Box gets only a hash. After a restore those words can be lost, the approval is not.

## RISKS
- Do not make a real deal until Box is connected.
- Box normally takes uploads at a different address from the one Fly lists, so uploading may need a fix.
- GitHub allows 60 requests an hour per address. VAULT asks at most 6 times an hour, but could share an address with others. If refused, the day is excused.
- Entries close before midnight PST on Friday 1 January.

## SPEND
$0.0258 recorded at list price ($0.0148 ELF, $0.0110 VAULT), of the $0.70 stop. Partner services: $0. Nothing pushed, no plan changed.

## TRY IT (PowerShell)
```powershell
cd C:\open\ransom-elf
npm start
start docs\shots\visual\room.mp4
```
Then open http://127.0.0.1:5173.

## STILL OWED BY TUSHAR
1. **Box, the only thing blocking the gate:** open https://fly.io/dashboard/your-org/sprites/connectors/new?type=box&sprite=ransom-vault, press Continue with Box and approve. On the connector's page set Sprite Labels to `ransom-vault` and keep "Allow all sprites" off. No folder is needed; VAULT makes its own.
2. **For Phase 3**, label `ransom-elf` on each. Paste each key only into Fly's page:
   - Deepgram: https://fly.io/dashboard/your-org/sprites/connectors/new?type=deepgram&sprite=ransom-elf
   - Pinecone: https://fly.io/dashboard/your-org/sprites/connectors/new?type=pinecone&sprite=ransom-elf
   - Gemini: https://fly.io/dashboard/your-org/sprites/connectors/new?type=gemini&sprite=ransom-elf
3. Is a card added to Fly? Until you say so, I stop at $0.70.
4. **Before publishing:** keep or hide your commit email. It is in every commit.
5. The room on a real phone: model, smooth or choppy, sound.

## VOICE SAMPLES AND NIBS LINES
None. Phase 3 did not run.

## QUESTIONS FOR REVIEWER
1. Is the stated gap acceptable (QUIT while Box is down, then a restore before the ending is written)? Only the owner of the Fly account can restore VAULT, and the photo still needs W.
2. Is it right that the witness door is opened and shut by the owner with a script? VAULT cannot change its own address settings.

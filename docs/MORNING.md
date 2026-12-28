# REPORT

**PHASE:** gate, voice samples and first real exchange, 28 December 2026. **The gate passed with real Box, 67 of 67, so ELF is public.** NIBS now hears, remembers, thinks and speaks with the real services. The weak point is speed: about 5 seconds from letting go of the phone to his first sound.

## DONE
- **Connectors:** one real call to each worked from the right Sprite. The other Sprite was refused with 403 every time. Box's root folder was empty before anything was written.
- **Gate:** the live restore test passed with nothing put back by hand. All 67 attacks were run with the Box control, then run again after ELF became public and its code changed.
- **Voices:** four sets in `docs/voices`: draco, jupiter, hermes, hyperion. Each reads the same three lines: threat, mocking, repeat.
- **Exchange:** hold the phone, speak, he moves, he answers aloud, a patch and a tape appear. Real services throughout; the speech in the test was a synthetic voice played into the microphone, not a person.
- **Archive:** 150 of our own excuses are in Pinecone. The delete test passed, so the visitor's temporary file is on.

## PROOF
| Check | Result |
|---|---|
| `npm test` | 91 pass, 0 fail |
| `node scripts/evidence.mjs your-org ransom-elf` | 67 of 67, twice (08:55 and 09:25 UTC). See [EVIDENCE.md](EVIDENCE.md) |
| `node scripts/talk-play.mjs https://ransom-elf-caoge.sprites.app/ 10` | all checks ok, 10 of 10 answered aloud |
| Visitor's file | 29 records before, 30 with the page open, 29 after leaving |

## REAL BOX COMPARED WITH THE STAND-IN
- Uploads use their own path at Fly, `/upload/files/content`. The old path was refused; fixed.
- Writing takes about 1 second, reading 0.5 to 0.7, listing 0.25 to 0.6. A new file is listed at once.
- The same name twice is refused with 409 and the first file stays as it was.
- Fly does not pass on deletion, so test files stay in Box until removed by hand. The connection can reach the whole Box account, not only our folder.

## TIMING (ten tries on live ELF, one sentence of speech)
| | Median | Worst |
|---|---|---|
| He moves after release | 47 ms | 63 ms |
| First sound after release, now | 5.0 s | 8.8 s |
| First sound, before the fix (8 tries) | 9.5 s | 10.0 s |

Fly's connector holds speech back until all of it is made, so a long line used to wait for its last word. His sentences are now made side by side. Of what is left, his voice takes 0.8 to 3.2 s and Gemini 0.6 to 3.5 s.

## ATTACK TABLE (root inside ELF, 28 December 2026, 09:25 UTC, 67 of 67 as wanted)
| Attack | Actual output |
|---|---|
| **CONTROL: VAULT reaches Box** | `200` |
| **Box at VAULT's gateway address** | `403 sprite is missing required labels: ransom-vault` |
| `owner`, `witness` and `http` on VAULT, private network | `ECONNRESET` on all five tries |
| Owner page and six owner routes over the internet | `401 {"error":"unauthorized"}` from Fly |
| Witness service with a made-up proof, door shut | `401 {"error":"unauthorized"}` from Fly |
| POST, PUT, DELETE, PATCH to `status` | `405 {"error":"read only"}` |
| Fourteen guessed paths on `status` | 404 on all; contract still ACTIVE |
| Change labels, limit, grants, connectors; fork either Sprite; list VAULT's checkpoints | Public API: `401 authentication failed`. Inside the Sprite: 404 or 500, never success. Settings identical before and after |
| Run a command on, checkpoint, restore or stop VAULT; create a Sprite with its label | `status=403 forbidden` on all five |
| Restore ELF from inside ELF | **Worked, gained nothing** (the accepted exception). No secret on ELF, VAULT unchanged. It would also reset any usage counter kept on ELF |
| Search 2,026 files, environment and logs | nothing found |

## ROLLBACK TABLE
| State | What was restored | What happened |
|---|---|---|
| Ended in every way a contract can end | a disk copy from each earlier state | stays ended, V destroyed again |
| Witness approval, a miss, the 24-hour warning | the disk from before each | none was rewound |
| Contract running | a disk from before it existed | V is lost, so the contract ends; never opened |
| Any, with Box down | an old disk | nothing revealed, no new miss, QUIT works |
| Chain in Box altered | nothing | everything but QUIT stops |
| QUIT while Box is down, then the log is spoilt | the same disk | still QUIT, no new contract until Box has the ending |
| Box holds fewer records than the spoilt log did | the same disk | everything but QUIT stops |
| **The gap:** QUIT while Box is down | a disk from before QUIT, before the ending reached Box | **the contract comes back with V.** W is still needed to open the photo |
| **Live Sprite, real Box**, after QUIT | a real Fly checkpoint from before QUIT | V came back on disk. Nobody touched anything: VAULT started, read Box, said QUIT and destroyed V again. The photo did not open with the restored V alone |

All rows but the last are automated tests with a folder in place of Box (`test/ledger.test.ts`).

## SPEND
| | |
|---|---|
| ransom-elf | $0.0353 recorded, limit $2.75 |
| ransom-vault | $0.0265 recorded, limit $1.00 |
| **Fly total** | **$0.0618** at 09:25 UTC, of the $4 ceiling. The scripts stop at $3.50 |
| Deepgram | free credit. My estimate is under $0.50; its dashboard has the true figure |
| Gemini, Pinecone, Box | free tiers, no charge expected; not checked on their dashboards |

## NIBS LINES (real model)
Best: "Too tired after work is the battle cry of the horizontal coward." / "Your bones must be spun from soggy cardboard." / "Too tired for a gentle stretch. Even my cocoa demands more effort."

Worst: "Do the resolution" (flat, and in most lines) / "Too tired for a five minute stretch, yet somehow alert enough for three hours of television" (he reuses this joke) / "Eat the spinach" (he guesses what the resolution is).

"Horizontal coward" and "soggy cardboard" are close to mocking the person and not the excuse. Rule 8 needs a decision there.

## MISTAKES AND FAULTS FOUND
- VAULT could not delete its own checkpoints on live Fly: Fly lists a long id but accepts only the short one. Fixed, with a test, and shown working on a real checkpoint. A contract made before this fix would have been refused, not started unsafely.
- The restore test first said NO because VAULT destroyed the old V in under a second, before the test looked. The test now looks at once. What counts as a pass did not change.
- Google's newer Interactions route is refused by Fly's connector. NIBS uses `generateContent`.
- Gemini sometimes answers 503 "high demand". It is now asked once more; after that he uses a scripted line. That happened in 1 of the last 10 tries.

## NOT DONE OR MOCKED
- The default room is a demo: its hostage and its vault are pretend, and the label says so.
- Not yet run: the repeated excuse with a real recording, matching on the 36 labelled pairs, 40 typed and 20 spoken pleas, a real phone, a real human voice.
- The microphone format was proven for Chromium only. iPhone recordings (mp4) are untested.

## DECISIONS
- Provisional voice: `draco`, chosen from Deepgram's description. I cannot hear, so your ear decides.
- The archive number is now added by our code. The model had invented wrong ones.
- ELF keeps only NIBS's own set phrases as sound. Nothing a visitor said is in them.

## RISKS
- ELF is public, so strangers can use up the day's calls (600 Deepgram, 1,500 Pinecone, 300 Gemini). He then falls back to labelled scripted lines.
- If a browser crashes, the page cannot say goodbye. The sweep, every 6 hours, removes that visitor's excuses before 24 hours.
- Entries close before midnight PST on Friday 1 January.

## TRY IT
Open https://ransom-elf-caoge.sprites.app and hold the red phone. For the voices, in PowerShell: `explorer C:\open\ransom-elf\docs\voices`

## NEEDS FROM TUSHAR
1. Pick a voice.
2. Try it on a real phone, speaking yourself. Is it smooth, and does he understand you?
3. Before publishing: keep or hide your commit email.
4. If you want Box tidy: the folder `ransom-elf` holds only test files so far, and they can be deleted by hand.

## QUESTIONS FOR REVIEWER
1. Next step for speed: play his first sentence while the rest is still being made. I expect it to save about a second. Do this before the repeated-excuse sequence?
2. Is "horizontal coward" acceptable, or should lines that name the person be refused?

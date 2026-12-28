# REPORT

**UPDATE, 28 December 08:05 UTC. Items 1 to 3 of the newest brief have not run: the connectors still do not exist on this Fly account.** The organisation list is empty and `fly sprites connectors list` says "Connected: none, Restricted: none" for both Sprites. Built meanwhile, tested only against a stand-in and not yet deployed: the archive (150 excuses, 15 numbered types), the visitor's temporary file with delete on leaving and a sweep, a delete proof that must pass before the file is switched on (`scripts/seed.mjs`), the new notice, and his "I don't even have the key" line. `npm test` 89 of 89, `shots.mjs` 20 of 20, `talk-play.mjs` 7 of 7 with mock partners. Fly's page says Box deletion is not forwarded, so test files will stay in Box until deleted by hand. The report below is the previous one.

**PHASE:** 2 gate and Phase 3. **None of the four connectors has reached Fly**, so the gate has not run and NIBS has no real voice yet. Everything that does not need them is built, tested against stand-ins and deployed privately. ELF is still private.

## CONNECTORS (checked from inside both Sprites, 28 December, last look 07:26 UTC)
| Connector | Needed on | What Fly says |
|---|---|---|
| Box | ransom-vault | no connection exists |
| Deepgram, Pinecone, Gemini | ransom-elf | no connection exists |

Fly's list for the organisation is `{"connections":[]}`. Inside each Sprite both `connections` and `restricted` are empty, so this does not look like a wrong label. The forms were probably not finished. The clicks are under STILL OWED.

## DONE
- **Decision 1:** the QUIT gap is stated in the README. VAULT deletes its own checkpoints when a contract is made and again when the witness accepts, and refuses to start if Fly still lists one. It takes none, and the owner page warns if one appears.
- **Decision 2:** failing test first. It found a real hole: with a spoilt log and Box down, VAULT thought there was no contract and would have begun a new one, so Box would never have learned of the ending. Fixed. VAULT also refuses to let Box win if Box holds fewer records than the spoilt log did.
- **Decision 3:** the live room skips the opening, always. At the first frame it cannot know yet whether a contract is running.
- **Decision 4:** Phase 3 started on private ELF.
- **Track 2, wiring only:** real microphone, notice before the first recording, Deepgram, Pinecone and Gemini calls, his mouth following real sound, a repeated excuse playing the visitor's real old recording, distress raised by the word list or the model, limits, fallbacks and labels.

## PROOF
| Check | Result |
|---|---|
| `npm test` | 86 pass, 0 fail |
| `node scripts/shots.mjs` | 20 of 20, before the last camera fix |
| `node scripts/live-play.mjs`, `vault-play.mjs` | 5 of 5 and 8 of 8, before the last two phone fixes |
| `node scripts/talk-play.mjs` | 6 of 6, with a fake microphone and a **mock gateway**. Proves the wiring, not the partners |
| `node scripts/evidence.mjs your-org stand-in` | 65 of 67 on the new build. The two NO rows need Box |
| `node scripts/secret-scan.mjs` | 364 file versions, nothing found |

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

## ATTACK TABLE (root inside ELF, 28 December 2026, 07:29 UTC)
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
| Search 1,985 files, environment and logs | nothing found |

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
| **Live Sprite**, after QUIT | a real Fly checkpoint | V came back on disk. VAULT started, read the record, said QUIT and destroyed V again. **Not a live pass:** Box was the stand-in, and I put its files back by hand, as Box would have kept them |

All rows but the last are automated tests with a folder in place of Box (`test/ledger.test.ts`).

## SPEND
| | Recorded at list price |
|---|---|
| ransom-elf | $0.0173 |
| ransom-vault | $0.0140 |
| **Total**, read before the last attack run | **$0.0312** of the $0.70 stop |
| Box, Deepgram, Pinecone, Gemini | $0, no call was made |

The card line in the brief was not filled in, so the $0.70 stop stays.

## TIMING
Not measured. Phone release to first sound needs the real services; `node scripts/talk-play.mjs <address> 20` measures it. With the mock gateway he moves within 200 ms of release, which does not depend on them.

## WHAT HAPPENS TO A RECORDING
- It stays in the visitor's own page and is gone when the page closes. ELF passes it to Deepgram and keeps nothing; it stores only daily call counts.
- Deepgram is asked not to use it for training, and Gemini not to store the request. Google's free tier may still use the words to improve its products. The notice says so.
- One visit: 25 turns. One address: 12 tries a minute. A recording: 12 seconds. A day: 600 Deepgram, 300 Pinecone and 300 Gemini calls. Over the limit he says so in character.

## VISUAL CRITIQUE (three weakest)
1. On a phone the typewriter and telephone still cover the bottom edge of the television.
2. The notice before the first recording is four sentences of small print. True, but not funny.
3. With the long sleeve on, his left hand is gone, so some gestures read less clearly.

New picture: `docs/shots/24-notice.jpg`.

## DOC CONFLICTS
- Google's documents now describe the Interactions API and call `generateContent` legacy. I used the new one.
- Deepgram's pages do not say whether webm or mp4 recordings are accepted. To be tested first.

## NOT DONE OR MOCKED
- **Track 1:** real Box, the live restore test with nothing put back by hand, the Box control, ELF public.
- **Track 2:** voice auditions, a real exchange, tuning the matching on labelled pairs (36 are ready, 0.86 is a guess), 40 typed and 20 spoken pleas against the real model, release-to-sound timing.
- **Stand-ins:** Box is a folder on VAULT. On live ELF NIBS uses scripted lines, a mumble and made-up phone excuses, all labelled.

## DECISIONS
- Pinecone turns excuses into meaning vectors; the comparison happens on ELF for that one request. No index, so no visitor's excuse is stored at Pinecone by us and none has to be deleted.
- The model's line is thrown away, and a scripted one used, if it is over 32 words, contains a link, or says he will release or delete the photo.
- Health, money and grief get a fixed gentle answer. The model still sees the words, only to raise the distress alarm.
- My provisional voice is `draco` (British baritone), chosen from Deepgram's description, not by ear.

## MISTAKES OF MINE, FIXED
- An edit removed the line that lets a mouse or finger lift the phone; only the keyboard worked. The older room check caught it. The new playtest now uses the mouse as well.
- After the notice the camera stayed close and the caption covered part of the phone. It now pulls back.

## RISKS
- Entries close before midnight PST on Friday 1 January. All real voice work, tuning and timing waits for the connectors.
- Box normally takes uploads at a different address from the one Fly lists, so uploading may need a fix.
- Do not make a real deal until Box is connected.

## PHONE
1. On the phone, open https://ransom-elf-caoge.sprites.app and sign in to Fly when asked, with the same login.
2. Turn the phone's sound on and touch the screen once.

Checklist: (1) Is it smooth or choppy, and which phone is it? (2) Can you read the caption and the three objects at the bottom? (3) Does holding the red phone work, without the page scrolling or a menu popping up? (4) Do you hear the ring and the mumble? (5) Can you reach QUIT at once? The microphone is not used until Deepgram is connected.

## TRY IT (PowerShell)
```powershell
cd C:\open\ransom-elf
node scripts/talk-play.mjs
npm start
```
Then open http://127.0.0.1:5173.

## STILL OWED BY TUSHAR
1. **Box:** open https://fly.io/dashboard/your-org/sprites/connectors/new?type=box&sprite=ransom-vault and press Continue with Box, then approve on Box's own page. Set Sprite Labels to `ransom-vault`, "Allow all sprites" off, and save.
2. **Deepgram, Pinecone, Gemini:** paste each key only into Fly's page, set the label `ransom-elf`, and save:
   - https://fly.io/dashboard/your-org/sprites/connectors/new?type=deepgram&sprite=ransom-elf
   - https://fly.io/dashboard/your-org/sprites/connectors/new?type=pinecone&sprite=ransom-elf
   - https://fly.io/dashboard/your-org/sprites/connectors/new?type=gemini&sprite=ransom-elf
3. Afterwards, `fly sprites api -o your-org /v1/oauth/connections` should list all four.
4. Fly card: yes or no.
5. The phone checklist above.
6. Before publishing: keep or hide your commit email.

## VOICE SAMPLES AND NIBS LINES
None. No real voice or model has run, so there is nothing honest to rank.

## QUESTIONS FOR REVIEWER
1. Is it acceptable that Pinecone only makes the vectors, with no stored index, so that nothing visitors say is kept?

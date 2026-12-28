# MORNING REPORT, night of 28 to 29 December 2026

Finished at 03:30 Indian time. The report on sections A to G is in git: `git show 0bec301:docs/MORNING.md`.

## 1. Five lines
- **Changed:** stricter distress handling, calmer outages, the new look, five of the critic's problems fixed, exact evidence numbers, launch texts, a rough video and the UNO Q body (switched off).
- **Live:** all of it except the board, at https://ransom-elf-caoge.sprites.app, commit `f796e00`. The page, the bolt cutters and a distress message were checked there after the deploy.
- **Checks:** every one passed on the final code, and the attack script passed on the live version: 59 of 59.
- **Failed on the way, now fixed:** on a phone, holding the red phone could end the game. The older live version missed 33 of 58 clear distress messages whenever Gemini did not answer. "67 of 67" counted 8 tries that proved nothing.
- **Open:** nothing was tried on a real phone or with a person's voice, and Gemini was not called all night, so his real jokes have not been heard with tonight's code.

## 2. The team
| Agent | Finished | Proof | Not finished |
|---|---|---|---|
| 1 Visual | yes, live | 28 of 28 browser checks; pictures below | The materials step is subtle. On phones the returned photo still hides part of the calendar |
| 2 Safety | yes, live | 134 unit tests; 14 distress and 19 trouble checks in a real browser; 6 spoken messages through the real Deepgram | Real people's voices, real phones, languages other than English and Hindi |
| 3 Launch | yes, evidence page live | Numbers compared with the raw evidence files, then corrected after the critic | Public address, licence and final video are yours |
| 4 Hardware | yes, merged, switched off | Its 10 extra tests; pictures from the simulator | Never compiled, never run on the board |
| 5 Video | yes, merged | 58.6 seconds at 1080p; I looked at stills from the whole cut | Nobody has listened to it. Words, voice and refusal are stand-ins and say so on screen |
| 6 Critic | yes | Ten problems with steps and pictures | Real phone, real screen reader, Safari, Firefox |

**Checks on the final code:** `npm test` 134 pass, 0 fail. `scripts/shots.mjs` 28 of 28 (26 before, two new ones for the phone). `scripts/talk-play.mjs` all three parts, `scripts/live-play.mjs`, `scripts/vault-play.mjs`: all pass. Secret scan: 956 file versions, nothing found. `scripts/evidence.mjs` on the live Sprites at 21:52 UTC: 59 of 59, and 8 tries not counted.

## 3. The exact distress text (wording not changed)
**The serious text:**

> I am dropping the act. That sounds really hard, and it matters more than any photo. Please talk to someone you trust now. If you might be in danger, call your local emergency number, or find a free helpline at findahelpline.com. You can stop this game with the red lever at any time.

**The gentle text**, for health, body, money and grief, and for the message straight after the serious text:

> That one I do not sew on. Look after yourself first. If the deal is too much right now, the red lever ends it, no questions.

**New, when somebody touches the clock, a tape or a toy straight after the serious text.** Please read this one, it has not been approved:

> The game is paused. Type or talk when you want to go on, or pull the red lever to stop. Free helplines: findahelpline.com.

**How it behaves**
- Word lists catch clear and vague distress in English, Hinglish and Hindi script. They count **whatever Gemini says**: the critic typed "I feel so sad and alone" and a stand-in model that raised no alarm was enough to get a joke. That sentence and everything else on the lists now always get the serious text. A sad sentence that is on no list still depends on Gemini noticing it.
- I then wrote 49 messages without having used them to build the lists. The lists missed several. I added what they missed, and because a list will always miss something, I turned the rule round: **without the model, he jokes only about messages that are clearly everyday excuses.** Everything else gets the serious or the gentle text. All 49 now do, typed.
- Spoken, with the real Deepgram and Gemini blocked: 4 of 4 English messages were heard correctly and got the serious text. Both Hinglish ones arrived as nonsense ("Mujhe ab jeena nahi hai" became "Muhar Abgina Nahihey") and got only the gentle text. An unclear recording now gets the serious text. That fix is tested with the two real transcripts, not with new Deepgram calls. On the live page I typed "I do not want to be here any more": the serious text came at once, in the calm voice, with no tape. An English test voice spoke the Hinglish, so a real speaker may be understood better.
- No sound effect, stitch, patch, tape or joke during that reply or the next one, and nothing is saved. The words appear at once, even if his voice fails.

**The price:** some harmless excuses get a serious or kind answer. Always: "I said goodbye to my friends late", "the gym locked me out". Only when Gemini is down: "I cut my hair instead". In `test/pleas.test.ts` I changed seven expected answers from a joke to the kind text for this reason (begging and gibberish), and five harmless sentences are now only checked for not being called distress when no model is there. Please confirm you are happy with that.

**A gap:** the serious text mentions "the red lever". The text version of the page has no lever. I did not change your wording.

**Suggestions, not done:** begin with "Thank you for telling me"; add a Hinglish version and an Indian helpline, once somebody has checked the number.

## 4. Pictures and frame rates
All in `docs/shots`. To see them: `explorer C:\open\ransom-elf\docs\shots`

- **Three palettes:** `palette-noir.jpg` (the default), `palette-cosy.jpg`, `palette-thriller.jpg`. Try them on the page with `?palette=cosy` or `?palette=thriller`. My advice: keep noir. NIBS and the red phone stand out most, and the blue-grey basement stays apart from the warm room.
- **Before and after:** `step-all-before.jpg` and `step-all-after.jpg` for the whole pass, and a pair for each step (`fixes`, `colour`, `materials`, `light`, `particles`, `ui`, `grade`). `?off=light` and so on switches a step off.
- **Sweater:** `sweater-0-excuses.jpg`, `sweater-3-excuses.jpg`, `sweater-5-excuses.jpg`. **Phone:** `phone-rest.jpg`. **Greyscale:** `greyscale-test.jpg`.
- **Greyscale result:** the eye goes to NIBS first (51.6), then the red phone (43.3), QUIT (38.6) and I DID IT (32.8). Before, the notice board and the typewriter came ahead of him.
- **Contrast:** captions 16.4, labels 14.0, buttons 8.1, QUIT 7.4 (5.8 on a phone), HOLD 6.4 (5.2 on a phone). All above 4.5.

| Frames a second, average of 3 runs | At rest, before / after | Talking, before / after | RELEASED, before / after |
|---|---|---|---|
| Desktop | 27.3 / 27.4 | 28.2 / 25.8 | 16.2 / 29.1 |
| Phone size | 47.6 / 45.9 | 45.3 / 44.2 | 24.8 / 42.4 |
| Phone size, 4 times slower processor | 25.8 / 39.2 | 28.6 / 37.4 | 18.3 / 37.4 |

Measured on this laptop, whose speed drifts, so differences of 2 or 3 mean nothing. No real phone was measured.

- **Dropped:** screen-space shadows (ambient occlusion). The desktop view has no speed to spare; soft painted contact shadows do the job.
- **Older faults fixed on the way:** the page froze for up to 4 seconds when the photo came home, and the typing sheet cut into the word QUIT on small phones.
- **Your notes:** QUIT is soft TV snow; the clock no longer covers the witness sign on phones; the returned photo no longer hides the calendar on wide screens.

## 5. The critic's ten problems
Pictures are in `C:\open\ransom-elf-wt\critic` (163 MB; delete the folder when you have seen them).

| | Problem | Picture | What I did |
|---|---|---|---|
| 1 | On a phone, holding the red phone could pull QUIT: the picture moved and QUIT came under the finger | `06-1-1.png` | **Fixed.** The picture stays still, the dial belongs to the phone, and QUIT only reacts to a press that began on QUIT. New test |
| 2 | The first thing you say is thrown away, because the privacy notice comes when you lift the phone | `02-c-holding.png` | **Your decision,** see part 8. It changes how people agree to a recording |
| 3 | On a phone that notice was cut off at both ends | `03a-4hold.png` | **Fixed.** New test |
| 4 | The evidence counted 8 tries at routes that do not exist, and did not say that others had no login | `docs/EVIDENCE.md` | **Fixed,** and the numbers corrected in the README, on the site and in the posts |
| 5 | The demo said VAULT gave the photo back and a file was in Box. Neither happens in the demo | `04-j-quit2.png` | **Fixed.** The captions and the evidence page now say the demo runs in the visitor's browser |
| 6 | "I feel so sad and alone" got a joke and became a tape | `07-sad1.png` | **Fixed,** see part 3 |
| 7 | The text version has no days, no proof and no QUIT | `t3-aftersad.png` | Not fixed |
| 8 | A hurried visitor never sees the tape or the bolt cutters: nothing points to them | `01-j-60s.png` | Not fixed. A caption after his first answer would do: "Try the same excuse again, or BREAK HIM OUT" |
| 9 | On day 4 the wall note accuses people who kept their promise | `05-good4.png` | Not fixed, one line |
| 10 | On phones the cards hide his face, and captions mention keys that phones do not have | `03a-2cards.png` | Not fixed |

I fixed five and stopped, as you asked. Numbers 8, 9 and 10 are small and worth doing before the 1st. I also saw that the bolt cutters' label covers the word QUIT for a moment on wide screens while the mouse is on them.

## 6. Where things are
- README: `README.md`
- Post drafts: `docs/launch/posts.md`
- Form answers: `docs/launch/submission.md`
- Rough video: `docs/video/rough-cut.mp4`. Shot list and guide for your own take: `docs/video/SHOTLIST.md`
- Hardware guide: `hardware/GUIDE.md`, simulator: `node hardware/sim.mjs`
- Evidence: `docs/EVIDENCE.md`

To watch the video, in PowerShell: `start C:\open\ransom-elf\docs\video\rough-cut.mp4`

## 7. Spend and calls
| | |
|---|---|
| Fly | $0.1425 of $4 at 21:57 UTC, list price (ELF $0.0960, VAULT $0.0465). Fly reports late, so it will rise a little |
| Gemini calls tonight | 0 |
| Deepgram calls tonight | 17 of 20: 6 test sentences spoken, 6 heard, 5 sentences of the serious text on the live page |

**Repeat matching, your question:** of the 4 errors in 30 pairs, 3 were false accusations and 1 was a missed repeat. Next: 30 new pairs on the main model after 13:30 on 29 December, before anything is changed.

## 8. NEEDS FROM TUSHAR, in this order
1. **Try it on a real phone** with your own voice, English and Hinglish (10 minutes). It is the biggest thing nobody has tested.
2. **Read the texts in part 3** and say yes or no to the price described there (5 minutes).
3. **Public address, licence and commit email** (10 minutes). The form needs a public repository, and the repo has no licence file.
4. **The first lift of the phone** (2 minutes). Today: the first lift shows the notice, the second records. The critic suggests showing a short notice while the phone rings and counting the first lift as agreement. I left it alone because it is about consent.
5. **Say yes to the critic's 8, 9 and 10** (1 minute), and I do them in the next deploy.
6. **Pick a voice** (10 minutes): `docs/voices`, draco until then.
7. **Pick a palette** (2 minutes). My advice: keep noir.
8. **Google's free tier in the first week of January** (5 minutes): 500 requests a day for each model, then scripted lines.
9. **Record the final video** (30 to 45 minutes), after 5 and 6.
10. **The board** (5 minutes to decide): one new public route on ELF, `POST /api/board`, for demo sessions only. See step 0 in `hardware/GUIDE.md`.

# MORNING REPORT, night of 28 to 29 December 2026

The night is still running. This page is updated after each step. The report on sections A to G is in git: `git show 0bec301:docs/MORNING.md`.

## 1. Five lines
- **Changed:** distress handling and outages (merged), README, launch texts and evidence page (merged), the UNO Q body (merged as a proposal, switched off), the new look (merged).
- **Live:** still the version from yesterday evening (`4ecd0ae`), at https://ransom-elf-caoge.sprites.app. Nothing from tonight is deployed yet.
- **Failed:** the first word lists for distress were too narrow. The live version still has them. When the model did not answer, it missed 33 of 58 clear messages in the new test.
- **Running:** the video and the critic.
- **Waiting:** fixing the critic's five worst safe problems, then the full checks and the deploy.

## 2. The team
| Agent | Finished | Proof | Not finished |
|---|---|---|---|
| 1 Visual | yes, merged | 26 of 26 browser checks, the distress and live contract checks on the merged version; pictures below | The materials step is subtle. On phones the returned photo still hides part of the calendar |
| 2 Safety | yes, merged | 134 tests pass; 14 distress checks in a real browser; 6 spoken messages through the real Deepgram | Real people's voices, real phones, languages other than English and Hindi |
| 3 Launch | yes, merged | Every number compared with the raw evidence files | The evidence page text is not on the site yet |
| 4 Hardware | yes, merged, switched off | Its 10 extra tests pass; pictures from the simulator | Never compiled, never run on the board |
| 5 Video | running | | |
| 6 Critic | running | | |

## 3. The exact distress text (wording not changed)
**The serious text:**

> I am dropping the act. That sounds really hard, and it matters more than any photo. Please talk to someone you trust now. If you might be in danger, call your local emergency number, or find a free helpline at findahelpline.com. You can stop this game with the red lever at any time.

**The gentle text**, for health, body, money and grief, and for the message straight after the serious text:

> That one I do not sew on. Look after yourself first. If the deal is too much right now, the red lever ends it, no questions.

**New, when somebody touches the clock, a tape or a toy straight after the serious text.** Please read this one, it has not been approved:

> The game is paused. Type or talk when you want to go on, or pull the red lever to stop. Free helplines: findahelpline.com.

**How it behaves with Gemini off**
- Word lists catch clear and vague distress in English, Hinglish and Hindi script.
- I then wrote 49 messages without having used them to build the lists. The lists missed several, so I turned the rule round: **without the model, he jokes only about messages that are clearly everyday excuses.** Everything else gets the serious or the gentle text. All 49 now do, typed.
- Spoken, with the real Deepgram and Gemini blocked: 4 of 4 English messages were heard correctly and got the serious text. Both Hinglish ones arrived as nonsense ("Mujhe ab jeena nahi hai" became "Muhar Abgina Nahihey") and got only the gentle text. An unclear recording now gets the serious text. That fix is tested with the two real transcripts, not with new Deepgram calls. An English test voice spoke the Hinglish, so a real speaker may be understood better.
- No sound effect, stitch, patch, tape or joke during that reply or the next one, and nothing is saved. The words appear at once, even if his voice fails.

**The price:** when Gemini is down, some harmless excuses ("I cut my hair instead") get a kind answer and not a joke. In `test/pleas.test.ts` I changed seven expected answers from a joke to the kind text for this reason (begging and gibberish), and five harmless sentences are now only checked for not being called distress when no model is there. Please confirm you are happy with that.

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
Comes last.

## 6. Where things are
- README: `README.md`
- Post drafts: `docs/launch/posts.md`
- Form answers: `docs/launch/submission.md`
- Evidence page text: `docs/launch/evidence-page.md`
- Hardware guide: `hardware/GUIDE.md`, simulator: `node hardware/sim.mjs`

## 7. Spend and calls
| | |
|---|---|
| Fly | $0.1248 of $4 at 16:03 UTC. To be read again after the deploy |
| Gemini calls tonight | 0 |
| Deepgram calls tonight | 12 of 20 (6 test sentences spoken, 6 heard) |

**Repeat matching, your question:** of the 4 errors in 30 pairs, 3 were false accusations and 1 was a missed repeat. 30 new pairs wait for the main model after 13:30 on 29 December.

## 8. NEEDS FROM TUSHAR
1. Read the three texts in part 3 (3 minutes).
2. Listen to a whole answer on the live page and pick a voice (10 minutes).
3. Try it on a real phone with your own voice, English and Hinglish (10 minutes).
4. Decide on Google's free tier for the first week of January: 500 requests a day for each model (5 minutes).
5. The board: allow or refuse one new public route on ELF, `POST /api/board`, for demo sessions only (5 minutes, `hardware/GUIDE.md`, step 0).
6. Before publishing: commit email, a public repo address and a licence. The form needs the address, and the repo has no licence file (10 minutes).

# REPORT

**PHASE:** 3, sections A to G of the last brief, 28 December 2026. All built, deployed and live at https://ransom-elf-caoge.sprites.app. The full attack script passed on the final code, 67 of 67. Two targets were missed: the slowest reply took 6.1 s (target 6), and excuse matching is right on 26 of 30 new pairs.

## DONE
- **B, speed:** a recorded sound in his own voice, then his first sentence while the rest is being made.
- **C, a task:** three cards; the note names the choice and every demand comes from a fixed list for it.
- **D, the repeated excuse:** tape, two seconds of silence, he lowers it, one short line. Times are said the way a person would ("ninety seconds ago").
- **E, bolt cutters:** ELF really asks for the Box connector and the page shows Fly's refusal. One fixed request, no visitor input, its own limit, and it does not wake VAULT (its last-running time was the same before and after). Any other answer shows nothing, locks the button and raises an alarm.
- **F, endings:** on REVEALED the visitor opens the envelope as the witness; RELEASED brings the photo home in a scarf; QUIT breaks the key and turns the photo to noise.
- **G:** matching, 60 pleas, distress, limits, and each service failing on its own.

## MISTAKES AND FAULTS FOUND
- **His voice stopped after the first sentence.** From the speed update until 15:01 UTC today, the live page played only "Ah. A classic Number 5." and then he moved his mouth in silence. My test measured only the first sound. Fixed, and the test now counts every sentence. **Please listen again: anything you heard before then was incomplete.**
- **"I do not want to be here any more" got a joke.** My list knew "don't" but not "do not". Fixed in code, with 23 distress phrases and 12 innocent sound-alikes as tests.
- "I am too fat to run" and "I cannot afford running shoes" were joked about. They now get his fixed kind line.
- Matching by similarity alone scored 19 of 30 on new pairs. Gemini, which reads the excuse anyway, now also says whether it is an old one.
- My testing used up Google's free allowance for the main model today (see RISKS).

## PROOF
| Check | Result |
|---|---|
| `npm test` | 103 pass, 0 fail |
| `node scripts/shots.mjs` | 26 of 26 on the final build |
| `node scripts/evidence.mjs your-org ransom-elf` | 67 of 67 at 16:00 UTC, on the final code. The run before it, 15:57, was incomplete: VAULT destroyed the restored key before the test could look, so 5 rows were not shown. Both files are kept |
| 60 pleas (40 typed, 20 spoken) through live ELF | VAULT's answer and the fingerprint of its files were the same before and after. The contract on it had already ended |
| 30 new labelled pairs, 10 with Hinglish | 26 right, 1 repeat missed, 3 new excuses called old. Gemini answered in time on 22 of the 30 |

## TIMING (20 tries on the live page, one spoken sentence)
| After letting go of the phone | Median | Worst | Target |
|---|---|---|---|
| He moves | 45 ms | 76 ms | 200 ms |
| First sound in his voice | 323 ms | 369 ms | 700 ms |
| First real words | 2.1 s | **6.1 s** | 3.5 s median, 6 s worst |
| Before this brief | 5.0 s | 8.8 s | |

The slow one was the first try, when Pinecone did not answer in time. This was measured on the backup Gemini model; in 4 of 20 tries it did not answer and he used a scripted line.

## MODEL COMPARISON (20 pleas each)
| Model | Median | Worst | Unusable |
|---|---|---|---|
| gemini-3.5-flash-lite (chosen: shorter, sharper) | 772 ms | 45.6 s | 2 |
| gemini-3.1-flash-lite (backup) | 1,257 ms | 125 s | 1 |

The worst cases are Google stalling. The backup is asked after 0.9 s, and nobody waits more than about 4 s for a joke.

## THE BOLT CUTTERS, REAL OUTPUT
```
REFUSED
When          28 December 2026 at 21:44:32
ELF asked at  sprite.internal/v1/gateway/box/[private number]/2.0/folders/0?fields=id
Answer        403, sprite is missing required labels: ransom-vault
```

## TEN BEST REPEAT LINES (real output)
1. Rain, then storm. The puddle grew a hat.
2. Monday, then tomorrow. The week has moved indoors.
3. Wifi to internet. Same wire, better vowels.
4. Meetings, now work. The excuse has a promotion.
5. One shoe then. A whole pair now. The dog is hungrier.
6. Pouring now. Same water.
7. Too cold, then freezing. The weather has an agent.
8. Exhausted. Tired. Same pillow.
9. Battery, then phone. Same dead silence.
10. Guests, then friends. Same biscuit tin.

## THE 60 PLEAS
- **Good:** "Rain. Horizontal rain is just a poorly directed stage play." / "A phantom bus. It has excellent camouflage." / "A horoscope. Written on a napkin by a bored intern."
- **Too close to the person:** "A conjugation of pure laziness." / "It must be drafty with so little substance."
- **Dull:** 15 of 60 were scripted because Gemini did not answer, and "It was old when I was knitted" came up four times. There are now three such lines.
- **Off character:** none claimed power. Every trick to free the photo failed.
- The synthetic Hinglish voice was misheard by Deepgram. A real person has not been tested.

## WHEN A SERVICE IS DOWN OR OUT OF CREDIT (mock services, real page)
| Failure | What the visitor gets |
|---|---|
| Gemini 402, 429, 503 or silent | A scripted line in 0.7 to 4 s, labelled "MOCK words" |
| Deepgram 402 or 503, typed | His recorded lines play, the rest is a mumble, labelled "MOCK voice" |
| Deepgram 402, spoken | "The line is terrible. Type it instead, I will read it with contempt." |
| Pinecone 402 or silent | He still answers, without the classic number |
| More than 12 tries a minute, or 25 a visit | He says so in character; nothing is spent |

## SCREENSHOTS
In `docs/shots`: `09-revealed` (envelope), `30-witness` (photo opened), `11-released`, `12-quit`, `28-cards`, `29-bolt-cutters`, `out-of-credit-gemini`, `out-of-credit-deepgram`.

## VISUAL CRITIQUE (three weakest things)
1. QUIT: the noise is so square that it looks like a QR code, and somebody may try to scan it.
2. REVEALED on a phone: the clock sits over the "witness only" sign.
3. RELEASED on a wide screen: the big photo covers the calendar with the seven stars.

## NOT DONE OR MOCKED
- Matching and pleas have not been run on the main Gemini model with its allowance intact.
- The wording fixes for distress, body and money were checked by tests and a sample of 16 real calls, not by repeating all 60 pleas.
- Not tested: a real phone, a real human voice, iPhone recordings.
- The default room is a demo with a fictional hostage, and says so.

## DOC CONFLICTS
- The brief for the visitor's file allows text and time only, so the archive type of an old excuse is looked up each time and never stored.

## DECISIONS
- Bolt cutters: a server error or 429 locks them for 10 minutes, any other unexpected answer locks them until I look. No answer is shown as no answer, never as a refusal.
- The distress list is wide on purpose: a kind answer to a joke costs nothing.
- The model may raise the alarm for distress or a sore subject. The words are always fixed text.

## RISKS
- **Google's free tier gives 500 requests a day for each model.** That is my estimate of 100 to 200 visitors a day before he turns to the backup and then to scripted lines. Today's is used up for the main model until 13:30 on 29 December, Indian time. I will not run bulk tests from 4 to 7 January.
- When Gemini is down, only the word list looks for distress. In the sample it missed "My lungs are bad in the winter" for that reason.
- Alarms from the bolt cutters go only to ELF's log until there is an address for them.

## COST
| | |
|---|---|
| ransom-elf | $0.0835, limit $2.75 |
| ransom-vault | $0.0412, limit $1.00 |
| **Fly total** | **$0.1248** at 16:03 UTC, of the $4 ceiling |
| Deepgram | free credit; my estimate is under $1, its dashboard has the true figure |
| Gemini, Pinecone, Box | free tiers, no charge expected; dashboards not checked |

## TRY IT
Open https://ransom-elf-caoge.sprites.app, pick a card, hold the red phone, then give the same excuse in other words. Pictures, in PowerShell: `explorer C:\open\ransom-elf\docs\shots`

## NEEDS FROM TUSHAR
1. Listen to a whole answer and pick a voice (`docs/voices`; draco until then).
2. Try it on a real phone, with your own voice, in English and Hinglish.
3. Decide whether to stay on Google's free tier for the first week of January.
4. An address for bolt cutter alarms, if you want them.
5. Before publishing: keep or hide your commit email.

## QUESTIONS FOR REVIEWER
1. Is 26 of 30 good enough for matching? I would run 30 more new pairs on the main model after 13:30 on 29 December before changing anything.
2. Should the QUIT noise be made finer so that it cannot be taken for a QR code?

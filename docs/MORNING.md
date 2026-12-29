# REPORT, 29 December 2026, evening: new jokes, ready but not deployed

Earlier reports are in git: `git log --oneline -- docs/MORNING.md`.

## PHASE
Last exceptions to the freeze. **The new jokes are committed but NOT live.** One timing check failed while this laptop ran slowly on battery, and nothing is deployed unless every check passes. The live site still runs the previous version.

## DONE
1. **Jokes rewritten to your direction.** By my judgement, 11 of 15 fresh excuses are clearly better than before, and the bar was 9. None is random or cruel; one is borderline. See below.
2. **Scripted lines** for when Gemini is down follow the same direction. They answer the exact excuse where they can, and fit the promise on the card.
3. **Tested by Tushar, 29 December:** he spoke to NIBS on the live site with his own voice, on a laptop, and also typed. Both worked. That was the version with the old jokes.
4. **Hinglish:** nothing changed. The setting we use is the one Deepgram documents. Eight public recordings of real Hinglish came back with 18% of the words wrong, against 17% for four in English. Computer-made Hinglish voices were 82 to 88% wrong with every setting, so they say little about real people.
5. **Pictures and videos:** all 539 image versions, one frame a second of all 3 video versions, and the metadata were checked. Nothing private was found, so nothing was removed.

## JOKES, OLD AND NEW
The new lines marked * were written after the one allowed fix. The others came before it.

| Card | Excuse | Old | New |
|---|---|---|---|
| Run | Lost headphones | Headphones. Lost in the great cushion canyon. | The headphones vanished. Your feet did not.* |
| Run | Friend cancelled | A friendship built on vanishing ink. | Your friend cancelled. The pavement did not. |
| Run | Shorts in the wash | Shorts in the wash. A soapy exile. | Your shorts were in the wash. You were not. |
| Run | The sun went down | Refused by the filter, so scripted | The sun went down. The streetlights did not. |
| Run | bahar bahut traffic tha yaar | Traffic tha yaar. A stationary metal poem. | Traffic was bad. The sidewalk has no cars. |
| Language | Videos too long | Ten hours. My cocoa grew cold. | The videos were long. You could have watched half. |
| Language | Microphone broken | A mute ghost. My cocoa weeps for it. | The microphone stopped. The mouth did not. |
| Language | Silent letters | No line, Gemini was failing | The letters were silent. You were not.* |
| Language | Nobody to practise with | Serious text | Serious text. Too careful, and accepted |
| Language | aaj class cancel ho gayi thi | Class cancel. A ghostly decree from an empty chair. | The class was cancelled. The language was not. |
| Scrolling | Looking for a recipe | A recipe. Salt and sorrow. | You looked for a recipe. In the dark. With no stove. |
| Scrolling | Group chat | A group chat. Did it have batteries? | The chat kept talking. You kept reading. |
| Scrolling | The news | The news. A parchment of yesterday. | The news happened. You were still looking at it.* |
| Scrolling | Charger next to the bed | No line | The charger is by the bed. The bed is not where the resolution lives.* |
| Scrolling | bas cousin ki shaadi ki photos dekh raha tha | Not run | The cousin is married. You are still looking.* |

- **Weakness:** too many lines have the shape "X did. Y did not."
- **Borderline:** the cousin line could be heard as a remark about being single. I added marriage and being single to the list of things he never mentions. I have not tested that again, because the calls were used up.

## THE EXACT DISTRESS TEXT
**Serious:**

> I am dropping the act. That sounds really hard, and it matters more than any photo. Please talk to someone you trust now. If you might hurt yourself or are in danger, call your local emergency number, or find a free helpline at findahelpline.com. You can stop this game with the red lever at any time.

**Gentle:**

> I am leaving that one out. Look after yourself first. If the deal is too much right now, the red lever ends it, no questions.

**Paused, unchanged:**

> The game is paused. Type or talk when you want to go on, or pull the red lever to stop. Free helplines: findahelpline.com.

## PROOF
| Check, on the new code | Result |
|---|---|
| `npm test`, which includes the distress and plea tests | 135 of 135 |
| `npm run shots` | 29 of 29 |
| `talk-play.mjs`: distress, trouble | both pass, with a stand-in for the partners |
| `talk-play.mjs`: talk | **Not settled.** 2 complete passes in 6 runs. Twice his first sound came after 2.1 and 2.4 s (the limit is 0.7 s), once the page could not be reached, and I did not keep the reason for the first failure |
| `live-play.mjs`, `vault-play.mjs`, `hardware/desk-play.mjs` | all pass |
| `secret-scan.mjs` | 1184 file versions, nothing found |
| Attack script, on the live version | 59 of 59 on the third run; 8 more tries reach nothing and are not counted |

**Why I think the slow sound is the laptop:** it was on battery at 34% and very slow (a simple counting loop took over 5 seconds). The old code was slow too: its first sound came after 1.2, 5.8 and 9.5 s in some runs. The sound also starts before any line I changed is reached. Against that: in my first comparison the new code was the slower one in 4 of 6 pairs. So the check has to pass on mains power before I deploy.

**Attack script, first two runs: 1 row failed, and the 4 rows after it did not run.** The script restores an old VAULT checkpoint and must catch the old key before VAULT destroys it, to prove that it is useless alone. VAULT was faster than the script all 8 times. I raised the number of looks from 4 to 15 and recorded when each key was destroyed; what must be true did not change. The sixth look caught it, and it could not open the photo.

**Checks I changed:** patterns in two browser checks that looked for the old scripted jokes now look for the new ones.

## SCREENSHOTS
In `docs/shots`: `03-new-excuse.jpg` (a new scripted line), `01-room.jpg`, `24-notice.jpg`, `28-cards-phone.jpg`.

## VISUAL CRITIQUE (three weakest)
1. The loading cards are plain and flat next to the room.
2. On the smallest phone, a label can still lie over his face while a control is selected.
3. The empty caption strip under the loading picture looks unused until the room opens.

## DOC CONFLICTS
None that I know of.

## NOT DONE OR MOCKED
- The new version is not deployed.
- No real phone and no real UNO Q board. One real person's voice so far, on a laptop.
- The new jokes have not been heard by voice on the live site.
- The rough cut uses stand-in words, voice and refusal, and says so on screen. It has the old jokes.

## DECISIONS
- Keep the new jokes: 11 of 15 is over your bar of 9.
- Do not deploy on a timing check that only passes sometimes.

## RISKS
- He will sometimes call a new excuse old when it shares words with an earlier one: 2 of 15 such pairs.
- Gemini's free tier is 500 requests a day for each model. After that he uses scripted lines and the label says so.

## COST
Fly $0.2162 of $4 at list price (ELF $0.1452, VAULT $0.0710). Today: **Gemini 130 calls**, 39 of them from the 40 extra you allowed. Deepgram about 155.

## TRY IT (PowerShell)
The live site, still with the old jokes:
```
start https://ransom-elf-caoge.sprites.app
```

## NEEDS FROM TUSHAR
1. **Plug the laptop in,** so the last check can run and the new version can go live.
2. **Your GitHub noreply address.** GitHub, Settings, Emails: it ends in `@users.noreply.github.com`. The commands for the public copy come with READY TO PUBLISH, after the deploy.
3. Film with `docs/video/FILMING.md`, and open the site once on a real phone.
4. Submit before midnight PST on Friday 1 January. That is 13:30 on Saturday 2 January in India.

## QUESTIONS FOR REVIEWER
None.

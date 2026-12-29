# REPORT, 29 December 2026: final small round, now frozen

Earlier reports are in git: `git log --oneline -- docs/MORNING.md`.

## PHASE
Final small round. Features are frozen: bug fixes only from here.

## DONE
1. **Distress texts:** your new wording is live. The helpline address is a link that can be tapped, the words stay until the visitor moves on, and he keeps a still face and a calm voice. On the smallest phone the longer text covered QUIT at first, so the picture now moves up to make room.
2. **Loading time:** the picture, his opening line and three real card buttons are there at once. The recording note can be answered while the room loads, and the room opens with that card.
3. **Visuals:** the TV's shadow on the ransom note is soft. The shelf is unchanged.
4. **Publishing:** ready, not run. See PUBLISHING below.
5. **Section E:** done, under 100 Gemini calls. See below.
6. **Video:** `docs/video/FILMING.md` is the one-page guide, with the UNO Q shot. The script, captions and rough cut (59.9 seconds) have the "last week" line and the note.

**Start-up did not get slower.** At first the new cards held the first picture back by about 0.13 s. The cause was their shadow and tilt, so they are flat now. First picture on this laptop: median 0.23 s, against 0.25 s for the old version measured side by side. Live site, last 6 runs: first picture 1.5 to 1.7 s and once 3.1 s, room after 14.3 to 19.1 s. Last round: 1.6 to 1.7 s and once 8.8 s, room after 14.6 to 15.6 s and once 22.9 s.

**Two bugs found on the way**
- A very quick tap on a card was lost on the live site, because the code behind the cards had not arrived. I wrote a check that failed, fixed it, ran every check again and deployed again.
- The video recorder missed the card and the note. Only the recorder was wrong.

## SECTION E, real services
**30 new pairs: 24 right.** 15 pairs were true repeats and 15 were different excuses that look alike.

| Result | Count | Which |
|---|---|---|
| False accusation | 2 of 15 | "It was too hot", then "My tea was too hot". "I was reading a book", then "I was looking for my book" |
| Missed repeat | 2 of 15 | "It was far too hot", then "garmi bahut thi yaar". "My neighbour would not stop talking", then "The man next door kept me chatting" |
| Plain answer, no verdict | 2 of 15 | "I missed my mum" and "My sister borrowed my shoes" |

I changed nothing. Both false accusations came from the model itself. In one missed repeat the model gave no answer in time. In the other it said "repeat" and he still treated it as new; I have not looked into why. Together with yesterday's 30: 50 of 60 right.

**15 everyday excuses:** 14 answers written by Gemini, 1 scripted. My judgement: about half are properly funny. The weakness is a habit: five of them ask a "Did...?" question.
- Best: "The squirrel method has reached the basement." "A fortress of down. The velvet traitor." "Pixels. A sprint through very small plastic."
- Weakest: "Two knots. A knot too far for history."

**5 complete spoken exchanges:** all on the real services, all with a real voice answer. His first real words came after 1.3 to 2.1 seconds. The visitors' voices were synthetic. **A sixth clip, in Hinglish, was not understood in three tries.** He said "I did not catch that. Try once more, or type it." and invented nothing. It is a computer voice, so I cannot say how a real person would do. Please try one Hinglish excuse aloud.

## THE EXACT DISTRESS TEXT
**Serious:**

> I am dropping the act. That sounds really hard, and it matters more than any photo. Please talk to someone you trust now. If you might hurt yourself or are in danger, call your local emergency number, or find a free helpline at findahelpline.com. You can stop this game with the red lever at any time.

**Gentle:**

> I am leaving that one out. Look after yourself first. If the deal is too much right now, the red lever ends it, no questions.

**Paused, unchanged:**

> The game is paused. Type or talk when you want to go on, or pull the red lever to stop. Free helplines: findahelpline.com.

## PUBLISHING: the dry run
Nothing was changed. The script reads the original and writes a new folder. The original stays as your private backup.

| Found in the full history | Count | Becomes |
|---|---|---|
| Your email as author or committer | 180, in 90 commits | your GitHub noreply address |
| Box gateway address | 4 | hidden |
| Private Sprite addresses | 7 | hidden |
| Fly organisation name | 68 | "your-org" |
| Fly access grant IDs | 28 | hidden |
| Fly session IDs | 42 | hidden |
| Email addresses inside files or messages | 0 | |
| Phone numbers | 0 | |
| Remarks about judges or tactics | 11, in old versions of this report | neutral words |
| Comments on other entrants | 0 | |

- Names, dates, order and all other content are compared with the original, and the script stops if anything else differs.
- **All commit numbers change,** so a number quoted in an old report no longer points anywhere. The README says so.
- A rehearsal copy with a made-up address installed from a clean folder, built, and passed 134 of 134 tests. That was before the last bug fix; run the same test on the real copy.
- The licence and README say Tushar Kumar Shah.
- Pictures and videos were not searched for text.

## PROOF
| Check, on the final code | Result |
|---|---|
| `npm test` | 134 pass, 0 fail |
| `npm run shots` | 29 of 29 |
| `talk-play.mjs`: talk, distress, trouble | all pass, with a stand-in for the partners. New: a card and the note answered while loading, on a slow network, on desktop and the smallest phone; the helpline link; QUIT clear of the serious text |
| `live-play.mjs`, `vault-play.mjs`, `hardware/desk-play.mjs` | all pass |
| `secret-scan.mjs` | 1141 file versions, nothing found |
| Attack script, before and after each of the two deploys | 59 of 59 all four times; 8 more tries reach nothing and are not counted |

**What went wrong on the way**
- One extra attack run stopped at its last step because this laptop lost its connection. I counted it as not passed, checked that VAULT held only my own two test contracts, wiped them and ran it again.
- Two deploy attempts stopped because Fly's control plane was unavailable. The live site kept working, and the third attempt went through.
- A video render in another of your projects slowed the first timings. I threw those away and measured again.

**Tests I changed:** the gentle wording in two checks, because you changed the text.

## SCREENSHOTS
In `docs/shots`: `01-room.jpg`, `27-loading.jpg`, `24-notice.jpg`, `28-cards-phone.jpg`.

## VISUAL CRITIQUE (three weakest)
1. The loading cards are plain and flat next to the room. That is the price of a fast first picture.
2. On the smallest phone, a label can still lie over his face while a control is selected.
3. The empty caption strip under the loading picture looks unused until the room opens.

## DOC CONFLICTS
None that I know of.

## NOT DONE OR MOCKED
- No real phone, no real person's voice, no real UNO Q board.
- The rough cut uses stand-in words, voice and refusal, and says so on screen.

## DECISIONS
- The Fly organisation name is hidden too, because with it the private addresses can be guessed.
- The repeat matching stays as it is, as you asked.

## RISKS
- He will sometimes call a new excuse old when it shares words with an earlier one: 2 of 15 such pairs today.
- Gemini's free tier is 500 requests a day for each model. After that he uses scripted lines and the label says so.

## COST
Fly $0.1938 of $4 at list price (ELF $0.1299, VAULT $0.0640). Today: **Gemini 76 calls** (67 for the pairs and jokes, 9 on the live site), Deepgram 24.

## TRY IT (PowerShell)
```
start https://ransom-elf-caoge.sprites.app
start C:\open\ransom-elf\docs\video\rough-cut.mp4
```

## NEEDS FROM TUSHAR
1. **Your GitHub noreply address.** GitHub, Settings, Emails: it ends in `@users.noreply.github.com`. Then this makes the public copy, and still pushes nothing:
   ```
   node C:\open\ransom-elf-wt\publish.mjs C:\open\ransom-elf YOUR-NOREPLY-ADDRESS C:\open\ransom-elf-public
   cd C:\open\ransom-elf-public; npm ci; npm test
   ```
2. Create the empty GitHub repo and push it yourself, from `C:\open\ransom-elf-public` only.
3. Film with `docs/video/FILMING.md`. Try one Hinglish excuse aloud, and open the site once on a real phone.
4. Try the UNO Q board (`hardware/GUIDE.md`), if you want that shot.
5. Submit before midnight PST on Friday 1 January. That is 13:30 on Saturday 2 January in India.

## QUESTIONS FOR REVIEWER
1. Is the dry-run list complete enough to publish?
2. Are 2 false accusations in 15 look-alike pairs acceptable for the freeze? I recommend yes.

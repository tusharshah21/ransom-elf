# RANSOM ELF

NIBS, a felt elf, is holding a silly photo hostage until you keep your New Year's resolution. Argue with him aloud, as long as you like: **the elf you argue with cannot release the hostage.**

![A dark basement desk. On an old television, NIBS the felt elf taps his watch next to a pixelated photo. Around him: a red phone, a typewriter, bolt cutters, a QUIT lever under glass and a ransom note.](docs/shots/01-room.jpg)

**Play it: https://ransom-elf-caoge.sprites.app** (an entry for [Fly.io Hack-mas 2026](https://fly.io/hackmas/))

## Play in 30 seconds
1. **Pick a card.** That is the resolution you have not kept.
2. **Give an excuse.** Before the phone rings, a short note says what is recorded, who gets it and when it is deleted. Choose "Use my voice" and hold the red phone while you talk, or choose "I'll type".
3. **Give the same excuse in other words.** He finds the tape. If you spoke the first time, he plays your own voice back at you.
4. **Press BREAK HIM OUT.** The elf's server really asks for the place where hostages are kept, and you see the refusal that comes back.

In a hurry? The TIME MACHINE skips a day. QUIT works at any time. For a version without 3D, add [`?text`](https://ransom-elf-caoge.sprites.app/?text) to the address.

He admits the main point himself, early on: "I don't even have the key. They don't trust me."

## How the lock works
![Two Sprites side by side. ELF can read eight status facts and a 12 by 12 blur from VAULT. The photo, both halves of the key, every command and the Box connector cannot cross.](docs/launch/two-sprites.svg)

There are two Fly.io Sprites, and only one of them has an elf in it.

- **ELF** serves the room and NIBS. It can ask VAULT two things: the contract status (eight facts) and a blur of the photo, 12 squares wide. It has no route, tool or login that releases anything.
- **VAULT** has no AI. Tested rules count the days, the misses and the endings. Making a deal, handing in proof, judging and quitting all happen on VAULT's own pages.
- **The photo is encrypted in the owner's browser,** and the key needs two halves. VAULT keeps one. The other exists only in the link the owner gives to one friend, the witness. It is never sent to either Sprite.
- **Every event is written to Box before VAULT's own disk,** so an old backup of VAULT finds out that a contract has ended. QUIT is the exception: it destroys VAULT's half of the key first and tells Box afterwards.
- **Nothing is shown by a timer.** It takes the agreed number of missed days, then a final 24 hours, and then the witness has to open the page. An outage never counts as a miss.

**We attacked it.** On 30 December 2026 we attacked the version that is live now, with a throwaway contract, and 54 of 55 checks came out as wanted. The one that did not is not a leak. To test an old backup of VAULT, the script must catch the old key before VAULT destroys it again, and VAULT was faster 15 times out of 15. So the four checks that need that old key could not run. Earlier the same day the script did catch it, and all 59 checks came out as wanted. VAULT's code has not changed since. 49 of the checks ran as root inside ELF. Eight more tries went to routes that do not exist inside a Sprite, so they prove nothing and are not counted. The others are a control, comparisons before and after, ELF restoring itself, and a test with an old backup of VAULT. One thing did work from inside ELF: it can restore its own disk. It gained nothing, because there is no photo and no key in the old copy either. Every row is in [docs/EVIDENCE.md](docs/EVIDENCE.md), and the design is in [SPEC.md](SPEC.md).

## What each connector does
All four are Sprites connectors, called through Fly's gateway, so our code never holds their keys.

| Connector | Which Sprite | What it does |
|---|---|---|
| **Box** | VAULT only | Keeps the encrypted photo and the record of every event. ELF is refused. The bolt cutters show you that refusal live. |
| **Pinecone** | ELF only | Names the type of your excuse from an archive of 150 that we wrote, in 15 types, and helps to find the ones you have used before. |
| **Gemini** | ELF only | Words his jokes and says whether an excuse is an old one. It has no tools. |
| **Deepgram** | ELF only | Turns your speech into words and gives NIBS his voice. |

If one fails, a scripted line, word matching or a mumble takes over, and the label in the corner says MOCK.

## What is real and what is fictional
**In the default room, fictional:** the hostage, the clock, the proof and the witness. The vault there runs the real rules file, but in your browser and on a pretend clock. It cannot reach a real contract. The corner label says so.

**In the default room, real:** the voice, the jokes, the memory for excuses, and the bolt cutters. The cutters send one fixed request to the real Box connector and show only Fly's exact refusal.

**Real contracts** run on VAULT. Its owner page is private, so a visitor cannot start one on our site. So far VAULT has only held test contracts.

## What happens to your words
- Your recording goes to Deepgram to become words. After that it stays only in the memory of your own page. That is the copy he plays back.
- The words of an excuse and the time go to Pinecone under a random number. They are deleted when you leave, and after 24 hours at most. In a real contract they stay until it ends.
- Google words his answers and may use what you said to improve its products. Say nothing private.

## Honest limits
- **The gap we know about.** If you QUIT while Box is down, and VAULT is then restored from an old checkpoint before the ending has reached Box, the contract comes back, with VAULT's half of the key. The photo still cannot be opened without the witness link, and pressing QUIT again closes it. To make this unlikely, VAULT deletes its own checkpoints before a contract starts, takes none, and warns the owner if one appears. Only the owner of the Fly account can restore VAULT.
- **An old checkpoint of VAULT, the witness link and the file in Box together open the photo.** It takes all three.
- **You have to trust the page.** A dishonest operator of VAULT could serve a changed page that leaks the key. That is true of any encryption done in a web page.
- **After QUIT, the unreadable file stays in Box** until the owner deletes it. If VAULT stops answering, [docs/EMERGENCY-QUIT.md](docs/EMERGENCY-QUIT.md) shows how to quit without it.
- **He is sometimes wrong about repeats.** On the latest 30 new pairs of excuses he got 24 right. He called two new excuses old, missed two repeats, and twice gave a plain answer without judging. On 30 other pairs the day before he got 26 right, with three false accusations and one missed repeat.
- **He can be slow, and sometimes he is scripted.** On 30 December 2026 we typed 15 everyday excuses on the live page. Gemini wrote all 15 answers. His first real words took a median of 3.0 seconds and at worst 5.4. Speaking adds the time it takes to turn your voice into text, which this test did not measure. Earlier that day, when we waited only 3 seconds for Google, 4 of 16 answers were scripted. Now one call may take 5 seconds, an excuse gets two calls at most, and after about 6 seconds he falls back to a scripted line. 15 excuses is a small test, so expect a scripted line now and then.
- **He is sometimes quiet while he thinks.** While he waits he makes small sounds, but only when the excuse is plainly an everyday one. If our word list is not sure, he makes no sound, because a joke noise after something serious would be worse than a pause. In the same test that left 3 of the 15 waits silent for more than 2 seconds, the longest 3.2. A caption says he is thinking.
- **The first visitor in a while waits a little.** The site sleeps when nobody is there. Waking it took about 2.5 seconds in our tests, and once almost 9.
- **Few real voices so far.** One person has argued with him by voice and by typing on the live site, on a laptop, and both worked. The timed tests used synthetic voices. No real phone has been tested.
- **Hindi mixed with English is only partly tested.** Deepgram already listens in its multilingual mode, with English and Hindi as hints. On eight short public recordings of real people it got about 18 words in 100 wrong, and on four English ones 17. We tried other settings: none was better without making English worse or slower, so we changed nothing. Computer voices reading Hinglish were mostly not understood.
- **He runs on Google's free tier.** An excuse costs about 1.6 Gemini calls (24 calls for 15 excuses in our test), and we stop at 600 calls a day. That is roughly 375 excuses, or about 90 visitors with 4 excuses each. This is an estimate, not a load test, and Google's own limit may come first. After that he falls back to scripted lines, and the label says so.
- **He is a joke, not help.** If somebody sounds in real distress he drops the act and gives a fixed, serious answer. The check behind that is a word list and the model. When the model cannot answer, he jokes only about messages that are clearly everyday excuses. No expert has reviewed it.

## Run it
Needs Node 24.

```
npm ci
npm start
```

Open http://127.0.0.1:5173. On your own computer there are no connectors, so NIBS is scripted, he mumbles, the bolt cutters have no lock to cut, and the label says what is a mock.

| Command | What it does |
|---|---|
| `npm test` | Tests the rules, the isolation and the pleas |
| `npm run vault` | VAULT on your computer, with a folder standing in for Box |
| `npm run elf` | ELF's own server (set `PORT` if VAULT is running too) |

**Optional, not tested on a real board yet:** a small body for NIBS on an Arduino UNO Q ([hardware/GUIDE.md](hardware/GUIDE.md)). It follows a pretend session on your own computer. The website knows nothing about it.

## Licence
[MIT](LICENSE), by Tushar Kumar Shah. The code is at https://github.com/tusharshah21/ransom-elf.

The history was edited once before publishing, to hide private details such as an email address, account names and private addresses. Commit dates were not changed. Commit numbers were, so a number quoted in an older report no longer points to a commit here.

## Credits
- [three.js](https://threejs.org) (MIT), [Vite](https://vite.dev) (MIT), [TypeScript](https://www.typescriptlang.org) and [Playwright](https://playwright.dev) (both Apache 2.0).
- Four guides from [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (Apache 2.0) were used as guidance: threejs-scene-setup, threejs-materials-lighting, game-feel and web-game-playtest. None of their files are in this repo.
- All art and sound are generated by code in this repo. NIBS's recorded phrases in `web/public/voice` were made with Deepgram by `scripts/voice.mjs`.

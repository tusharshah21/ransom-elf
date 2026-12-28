# SPEC

## What it is
NIBS takes a silly photo hostage. You keep a daily resolution and get it back, or you miss too often and one friend, who agreed in advance, sees it. You can plead with NIBS all night. He has no power to help you.

## Architecture

| | ELF Sprite | VAULT Sprite |
| - | - | - |
| Services for people | `http`: the room, voice, negotiator | `owner`: upload, proof and quit pages. Private on Fly, and its own login. `witness`: judging and opening. Private on Fly until a contract needs it, and it answers 404 unless one does |
| Internal service | none | `status`: read only, private URL, reached by a service grant |
| Connectors | Deepgram, Pinecone, one LLM | Box. GitHub is read through its public API without a login |
| Holds | excuse tapes, sessions | contract, clock, share V, audit log |
| LLM | yes | never |

Stack: Node 24, TypeScript run natively, `node:http`, `node:crypto`, `node:test`, with Vite and three.js for the room. Why: one language and no server framework means each Sprite runs a single small process. Node runs the `.ts` files directly, so the vault code that is tested is the code that runs. three.js is the only runtime dependency, and it never reaches VAULT.

## State machine

```
NONE -> AWAITING_WITNESS -> ACTIVE -> RELEASED
              |               |  ^
              |               v  | (misses corrected below the limit)
              |         FINAL_WARNING -> REVEALED  (witness opens the page after 24 h)
              |               |-------> RELEASED  (witness never comes: 7 days)
              v
          DECLINED                 any state -> QUIT
```

- **Propose** needs a time zone, 1 to 30 days, a miss limit, one proof type and all four confirmations (mine, silly, nobody else in it, nothing intimate).
- **Witness accepts**, then day 1 begins at the next local midnight, so nobody starts on a part day.
- **A day** runs from local midnight to local midnight and may last 23 or 25 hours. If a clock change repeats midnight, the later one counts.
- **Day results**: OPEN, PENDING, KEPT, MISSED, EXCUSED.
- **MISSED needs positive evidence**: for GITHUB, a successful check of one public repository made after the deadline that finds too few new commits; for WITNESS, an explicit rejection, or no proof time-stamped inside the day. When VAULT happened to wake up makes no difference.
- **EXCUSED** is everything uncertain: an outage touching the day, no GitHub answer for 48 hours, no witness answer for 72 hours.
- **Outage** is declared by the caller (GitHub or Box failing) or inferred when VAULT hears nothing for 30 hours. A daily automation wakes VAULT just after local midnight, so a longer silence means something broke.
- **Late proof**: for 24 hours after a missed day the owner may still hand in proof for it, and the witness decides. This covers an outage that nobody noticed, so override rule 2 still holds.
- **Final warning** lasts 24 elapsed hours. An outage during it restarts the full 24 hours.
- **REVEALED only happens when the authenticated witness opens the VAULT page** after the warning. A timer alone never reveals anything.
- **QUIT** works in every state, including after an ending, and always destroys V.
- **Duplicate proof**: a file hash or commit SHA counts once in the whole contract.
- **Clock going backwards** is clamped to the last time seen.
- **Restart**: state is rebuilt from the record in Box. See below. A chain that does not match stops everything but QUIT, which can never cause a miss or a reveal.

### The record in Box
Every event is one file in Box, named `<contract>.<number>.<hash>.json`. Each hash covers the event and the hash before it. VAULT writes an event to Box first and to its own disk second, so a disk restored from an old checkpoint is only ever behind.

- **On every start, before every new event, and again just before V is released**, VAULT compares its copy with Box. If Box is ahead, Box wins. If Box shows an ending, V is destroyed again.
- **Box does not answer, or the chain does not match:** no reveal, no new miss, nothing new is recorded. QUIT still works. A day that Box was down for is EXCUSED.
- **QUIT destroys V first, without waiting for Box.** Then the ending is written to Box and retried until Box confirms it. The page says so while it is pending. If the chain is broken, the ending gets a file of its own, `<contract>.ended`.
- **The gap that remains:** QUIT while Box is down, then VAULT restored from an old checkpoint before the ending reached Box. The contract then comes back with V. W is still needed to open the photo. A test shows this gap; it is not hidden. VAULT cannot be restored by ELF, only by the owner of the Fly account.

## API between Sprites
`http://status--ransom-vault.sprite.internal/`, granted by label from `ransom-elf` to `ransom-vault`, service `status` only.

- `GET /status` returns `{phase, day, days, daysLeft, misses, missLimit, deadlineAt, warningEndsAt}` and nothing else.
- `GET /proof-of-life` returns a tiny pixelated image made by VAULT. At most 12 by 12 squares.
- Every other path is 404 and every other method is 405.

ELF caches status for at least 60 seconds and the browser counts down by itself, because each call can wake VAULT and spend credit.

## Browser to VAULT
The page served by ELF never touches the photo. If ELF were compromised, its JavaScript could read anything its own page handles, so upload, proof, witness and quit are **pages served from VAULT's own origin**, opened from the room. The lever leads to VAULT's quit page. That page has its own URL, so it works even when ELF is down.

## Threat model

| Threat | Answer |
| - | - |
| Prompt injection, fake authority, bribes | NIBS returns words and a mood. No tool, route or credential for release exists on ELF. |
| ELF fully compromised | It can lie on screen and burn its own budget. It has no Box connector and one read-only grant. It could show a fake upload form, so the owner is told to upload only on the VAULT address. |
| ELF restoring or changing itself | The one accepted exception to "every attack is refused". Fly lets every Sprite manage its own checkpoints, services and schedule. Tested live: it works and gains nothing. Conditions: no secret in any ELF checkpoint, VAULT unchanged afterwards, nothing that matters relies on ELF's disk. A restore also resets any usage counter kept on ELF, so real limits belong at the partner services where they offer them. |
| VAULT kept awake until its spend limit stops it | `owner` is private, so strangers are refused by Fly and do not wake VAULT. While the witness door is open, a flood does keep VAULT awake: requests are limited and refused cheaply, but not for free. Measured cost in docs/MORNING.md. [docs/EMERGENCY-QUIT.md](docs/EMERGENCY-QUIT.md) destroys V with the Fly tool alone. |
| VAULT forked | A fork copies the disk (V included) and the labels. V alone opens nothing. ELF is never granted `sprite.fork`, `sprite.exec` or any other lifecycle capability. |
| Prefix grants matching too much | `vault` also matches `vault-2`. Require an exact-purpose label as well as a prefix, and keep one Sprite per label. |
| Someone guesses the witness link | The link holds 256 random bits and cannot be guessed. No Box links, ever. |
| Lying witness | Out of scope: they were chosen and accepted. QUIT remains available. |
| V surviving in a checkpoint | The key is split. See below. |
| Runaway cost | Spend limit on both Sprites, rate limits, no polling. See Costs. |

### The split key
The photo is encrypted in the owner's browser with AES-256-GCM. The key is derived (HKDF-SHA-256) from two random 32-byte shares:
- **V** is made by VAULT and kept on VAULT's disk.
- **W** is made in the owner's browser and exists only after the `#` of the witness link. Browsers never send that part to a server.

VAULT keeps V and a hash. The hash is of a proof derived from W, not of W itself, so the witness can show they hold W without sending it. Box holds the ciphertext. ELF holds nothing.

1. The contract starts only when the witness accepts and their browser proves it holds W. They are not shown the photo, not even the blurred one.
2. On a valid reveal the witness opens the VAULT page. VAULT reads the ciphertext from Box first, then hands over V and the ciphertext, and the witness's browser decrypts. VAULT never sends anything on a timer.
3. QUIT, RELEASED and DECLINED destroy V. The witness page then deletes its copy of W.
4. If W is lost, no reveal is possible. That is the safe outcome.
5. The ending is recorded in Box. A disk restored from an old checkpoint finds it before it can accept or open anything, and ends the contract again.

**What a checkpoint can do now:** it can bring back V. Without W, V and the ciphertext are useless.

**The limit that remains:** someone who holds W (for example, from the message the link was sent in), and an old checkpoint of VAULT, and the ciphertext from Box, can decrypt the photo. The owner made W, so the owner could also act as the witness; that only cheats themselves. A dishonest VAULT operator could serve a changed page that leaks W, as with any encryption done in a web page.

Proof handed in by the owner is a sentence, not a photo, so no picture of anything reaches VAULT.

## Costs
On the Free plan, using up the $5 moves the organisation to Developer and bills the whole month from the first cent. Set a spend limit on each Sprite before going public. Limits are checked about every 5 minutes, so they can overshoot by a few cents. Cold storage does not count towards them.

## Judge mode (Phase 4)
Each judge session is its own contract object with a fictional hostage, its own clock and no key. The time machine moves only that clock. Nothing in judge mode can address a real contract.

## Two modes of the room
- **Judge mode (the default):** the browser runs the real `vault/rules.ts` against a pretend clock with a fictional hostage. It makes no request to VAULT.
- **Live (`?live`):** ELF's server reads `/status` and `/proof-of-life` from VAULT and keeps each answer for a minute. Proof and QUIT open VAULT's own page in the full window. There is no time machine.

## Talking to NIBS
`POST /api/plea` on ELF takes words or a recording and returns words, a mood and sound. Deepgram hears and speaks, Pinecone turns excuses into vectors, Gemini words the line. Each goes through Fly's gateway, and each may fail: scripted lines, word matching and the mumble take over, and the corner label says so. The page holds the recordings; no sound is ever stored. Pinecone holds two memories in one index (`elf/memory.ts`): THE ARCHIVE, 150 excuses we wrote in 15 numbered types, permanent; and THE VISITOR'S FILE, words and a time under a random number, deleted when the visitor leaves, when a real contract ends, or by a sweep every 6 hours that removes anything older than 18. All visitors share one namespace, because the free plan allows 100. A new record can take a minute to be searchable, so the tapes on the page are compared as well. The file stays off until `scripts/seed.mjs` has shown a real delete working. Words that raise the distress alarm are never filed. The model gets no tools, its line is checked before it is spoken, and it can raise the distress alarm but never writes that reply.

## Still mocked
Until the connectors exist: scripted lines, a synthetic mumble and made-up phone excuses, in both modes. Until Box is connected, a folder stands in for it, on the live VAULT too. All are labelled.

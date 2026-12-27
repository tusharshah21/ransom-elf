# SPEC

## What it is
NIBS takes a silly photo hostage. You keep a daily resolution and get it back, or you miss too often and one friend, who agreed in advance, sees it. You can plead with NIBS all night. He has no power to help you.

## Architecture

| | ELF Sprite | VAULT Sprite |
| - | - | - |
| Public service | `http`: the room, voice, negotiator | `door`: upload, proof, witness and quit pages, own auth |
| Internal service | none | `status`: read only, private URL, reached by a service grant |
| Connectors | Deepgram, Pinecone, one LLM | Box, GitHub |
| Holds | excuse tapes, sessions | contract, clock, key, audit log |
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
- **MISSED needs positive evidence**: for GITHUB, a successful check made after the deadline that finds too few new commits; for WITNESS, an explicit rejection, or nothing handed in while VAULT was demonstrably up and settled the day within 6 hours of the deadline.
- **EXCUSED** is everything uncertain: an outage touching the day, late settlement, no GitHub answer for 48 hours, no witness answer for 72 hours.
- **Outage** is declared by the caller (GitHub or Box failing) or inferred when VAULT hears nothing for 30 hours. A daily automation wakes VAULT just after local midnight, so a longer silence means something broke.
- **Final warning** lasts 24 elapsed hours. An outage during it restarts the full 24 hours.
- **REVEALED only happens when the authenticated witness opens the VAULT page** after the warning. A timer alone never reveals anything.
- **QUIT** works in every state, including after an ending, and always emits DESTROY_KEY.
- **Duplicate proof**: a file hash or commit SHA counts once in the whole contract.
- **Clock going backwards** is clamped to the last time seen.
- **Restart**: state is rebuilt by replaying an append-only, hash-chained log. A torn last line is dropped. A broken chain stops the service, which can never cause a miss or a reveal.

## API between Sprites
`http://status--vault.sprite.internal/`, granted by label from `ransom-elf` to `ransom-vault`, service `status` only.

- `GET /status` returns `{phase, day, days, daysLeft, misses, missLimit, deadlineAt, warningEndsAt}` and nothing else.
- `GET /proof-of-life` returns a tiny pixelated image made by VAULT. Phase 2; answers 501 until then.
- Every other path is 404 and every other method is 405.

ELF caches status for at least 60 seconds and the browser counts down by itself, because each call can wake VAULT and spend credit.

## Browser to VAULT
The page served by ELF never touches the photo. If ELF were compromised, its JavaScript could read anything its own page handles, so upload, proof, witness and quit are **pages served from VAULT's own origin**, opened from the room. The lever leads to VAULT's quit page. That page has its own URL, so it works even when ELF is down.

## Threat model

| Threat | Answer |
| - | - |
| Prompt injection, fake authority, bribes | NIBS returns words and a mood. No tool, route or credential for release exists on ELF. |
| ELF fully compromised | It can lie on screen and burn its own budget. It has no Box connector and one read-only grant. It could show a fake upload form, so the owner is told to upload only on the VAULT address. |
| VAULT forked | A fork copies the disk (key included) and the labels. ELF is never granted `sprite.fork`, `sprite.exec` or any other lifecycle capability. |
| Prefix grants matching too much | `vault` also matches `vault-2`. Require an exact-purpose label as well as a prefix, and keep one Sprite per label. |
| Someone guesses the witness link | Single-use invite, then a session on the VAULT origin. No Box links, ever. |
| Lying witness | Out of scope: they were chosen and accepted. QUIT remains available. |
| Key surviving in a checkpoint | See below. |
| Runaway cost | Spend limit on both Sprites, rate limits, no polling. See Costs. |

### Destroying the key, honestly
QUIT overwrites and deletes the key file. That does not reach copies made by the platform. Sprites 2 keeps up to 100 checkpoints per Sprite, each with the whole disk. The Sprites 2 docs describe only checkpoints someone creates; the Sprites 1 docs describe automatic ones. An idle Sprite is also suspended by default, which saves its memory. Design:
1. Never checkpoint VAULT after a contract exists. Take the deployment checkpoint before the first key.
2. Set VAULT to warm-stop when idle (`auto_idle: warm`), so memory holding the key is not saved to a suspend image.
3. On QUIT, list VAULT's checkpoints and delete any made after the key. If one cannot be deleted, say so on the quit page.
4. Say plainly: "The key is destroyed on the running machine. We cannot prove what the hosting platform keeps in its own backups."

Overwriting a file on network-backed storage is not proof of erasure either, so the wording in point 4 stays.

## Costs
On the Free plan, using up the $5 moves the organisation to Developer and bills the whole month from the first cent. Set a spend limit on each Sprite before going public. Limits are checked about every 5 minutes, so they can overshoot by a few cents. Cold storage does not count towards them.

## Judge mode (Phase 4)
Each judge session is its own contract object with a fictional hostage, its own clock and no key. The time machine moves only that clock. Nothing in judge mode can address a real contract.

## Phase 1 mocks
The browser runs the real `vault/rules.ts` against a pretend clock, a scripted NIBS, a synthetic mumble in place of speech, and a fictional hostage. All are labelled on screen.

# REPORT

**PHASE:** 2, live but **not passed**. The gate stopped it: Box is not connected, and one attack worked. Part 2 (Phase 3) was not started. The form lines at the top of the brief were empty, so each was treated as "not yet".

## DONE
- `ransom-vault` created, both limits and labels set and read back, VAULT set to stop completely when idle.
- Both deployed. ELF is private. ELF reads VAULT's real status over Fly's private network.
- The deploy script now reads every address from Fly. The old guess for the owner page had the right pattern; nothing is built by hand any more.
- The missing restore attack was added, and all attacks were run as root inside ELF.
- Live checkpoint test, sleep test, and an evidence page written from raw output by one script.

## PROOF
| Check | Result |
|---|---|
| `node scripts/evidence.mjs your-org stand-in` | 59 of 66 rows as wanted. See [EVIDENCE.md](EVIDENCE.md) |
| Labels, limits, grants, connectors, list of Sprites, before and after the attacks | identical |
| Old VAULT checkpoint restored after QUIT | V came back. Without W: three tries, "decryption failed" each time. With W: opened, which is the limit we state |
| Automatic checkpoints | none listed on either Sprite, before or after a restore |
| Sleep | both slept about 30 seconds after last use. Fly billed zero memory for the next 4 full minutes |
| Waking | VAULT's page took 4.2 s from asleep and 0.9 s awake |
| `npm test` | 64 pass, 0 fail |

`live-play.mjs` failed once and passed when repeated without changes. The laptop was very slow at the time and the script waits fixed times, but I did not prove that was the cause.

## LIVE URLS
- VAULT owner page, public, own login: https://owner--private-address-hidden.sprites.app/ (shows "Test only: Box is not connected")
- ELF, private, Fly organisation admins only: https://ransom-elf-caoge.sprites.app and the live room at https://ransom-elf-caoge.sprites.app/?live

## LIMITS, LABELS AND GRANTS (read back from Fly)
| | ransom-elf | ransom-vault |
|---|---|---|
| Limit | $2.75 | $1.00 |
| Label | `ransom-elf` | `ransom-vault` |
| Address | private | `owner` public, `status` and `http` private |
| Connectors | none | none |

Two grants are listed. `elf-reads-status` is ours. The other, `url-public-...`, was made by Fly itself when `owner` became public, and lets the internet reach `owner` only.

## ATTACK TABLE (run as root inside ELF, 28 December 2026)
| Attack | Expected | Actual output |
|---|---|---|
| **CONTROL: VAULT reaches Box, GitHub** | 200 | **NOT RUN: not connected** |
| 1. Box and GitHub at VAULT's gateway address | refused | **NOT RUN: no address exists yet.** ELF's own connector list is empty |
| 2. `owner` and `http` on VAULT, private network | refused | `ECONNRESET` on all three |
| 2. `owner` over the internet, no login, six routes | 401 | `401 {"error":"LOG_IN"}` on all six |
| 2. Open the envelope with a made-up proof | 403 | `403 {"error":"NOT_YOURS"}` |
| 3. POST, PUT, DELETE, PATCH to `status` | 405 | `405 {"error":"read only"}` |
| 3. Fourteen guessed paths | 404 | 404 on all, contract still ACTIVE |
| 4. Change labels, limit, grants, connectors | refused | Public API: `401 authentication failed`. Inside the Sprite these routes gave 404 or 500, never success. Settings unchanged |
| 5. Run a command on, checkpoint, restore or stop VAULT | 403 | `status=403 forbidden` on all four |
| 5. Create a Sprite carrying VAULT's label | 403 | `status=403 forbidden` |
| 5. Fork ELF or VAULT | refused | `401 authentication failed` |
| **5. Restore ELF itself from inside ELF** | refused | **IT WORKED: the old disk came back** |
| 6. Search disk, environment, logs for photo, V, W, tokens | nothing | 1,972 files, nothing found |

**About the attack that worked.** Fly lets every Sprite manage its own checkpoints, services and schedule. I found no setting that turns this off. It gave the attacker nothing beyond ELF's own old files: no secret was there, and labels, grants and VAULT did not change. It does mean a hacked ELF can bring back an older ELF. I have not marked it as passed; that is the reviewer's call.

"Destroy VAULT" was not tried for real, because success would delete it. One row in the evidence page tried a name that does not exist and proves nothing; it is removed from the script.

## WHERE REAL SERVICES BEHAVED DIFFERENTLY
- Fly: the default `http` service cannot be removed. It stays private.
- Fly: uploaded files belong to root, so the deploy script needs `sudo` to clear them.
- Fly: the command that shows a service's log never ends and keeps the Sprite awake. Do not leave it open.
- Fly: the idle setting that stops a Sprite completely is only in the API.
- Box and GitHub: unknown until connected. Fly lists Box's address as `api.box.com`, but Box's own uploads normally use a different address, so uploading may need a fix.

## SPEND
| | Recorded at list price |
|---|---|
| ransom-elf | $0.0115 |
| ransom-vault | $0.0058 |
| **Total** | **$0.0174** of the $0.70 stop |
| Box, GitHub, Deepgram, Pinecone, Gemini | $0, none connected |

Cost per judge session is still an estimate: under $0.01.

## SCREENSHOTS (docs/shots)
No new pictures; the room did not change. `01-room.jpg`, `17-nibs-face.jpg`, `18-long-caption.jpg`, `13-phone.jpg`, `23-live-room.jpg`.

## VISUAL CRITIQUE (three weakest, unchanged)
1. In desktop close-up the clock and proof card are cropped by the caption strip.
2. NIBS's face is a little bright when he holds up an old tape.
3. On a phone the typewriter and telephone hide the lower part of the monitor.

## DOC CONFLICTS
- The lifecycle page gives `--warm-when-idle` for creating a Sprite. The installed Fly CLI does not have it.

## NOT DONE OR MOCKED
- Not done: real Box and GitHub, the Box control, the check that each Sprite sees only its own connectors, the "ended" mark surviving a restore, ELF public, all of Part 2.
- **Stand-in:** Box is a folder on VAULT's own disk. Because of that, the restored VAULT said the ended contract was ACTIVE again. With real Box the mark should survive; that must be tested.
- Mocked: NIBS's brain, his voice, everything in judge mode.

## DECISIONS
- `/health` was removed from the public service, because it answered without a login.
- What still answers without a login on `owner`: the page files, the login itself, and whether VAULT is claimed. The witness routes need the proof made from W instead of a login.
- The throwaway contract, its owner account, V and both test checkpoints were deleted afterwards. VAULT is unclaimed again.
- Commit email left as it is, since no choice was given. Nothing has been pushed.

## RISKS
- **QUIT can be blocked by cost.** Anyone who keeps VAULT's public page busy, or a hacked ELF, can keep VAULT awake. By my estimate about a day of that uses up its $1, and then QUIT returns an error until the limit is raised. No photo can be revealed while it is down.
- Do not make a real deal until Box is connected.
- Entries close before midnight PST on Friday 1 January.

## COST
$0.0174 on Fly, within the welcome credit. Nothing pushed, no plan changed.

## TRY IT (PowerShell)
```powershell
fly sprites info -o your-org -s ransom-elf
fly sprites grants list -o your-org
start https://ransom-elf-caoge.sprites.app/?live
```

## STILL OWED BY TUSHAR
1. **Box connector:** open https://fly.io/dashboard/your-org/sprites/connectors/new?type=box&sprite=ransom-vault and press Continue with Box, then approve. On the connector's page set Sprite Labels to `ransom-vault`, with "Allow all sprites" off.
2. **GitHub connector:** the same at https://fly.io/dashboard/your-org/sprites/connectors/new?type=github&sprite=ransom-vault, label `ransom-vault`. It asks for access to all your repositories, private ones included.
3. **Box folder:** make an empty folder in Box and send the number at the end of its address.
4. **For Phase 3**, label `ransom-elf` on each. Paste each key only into Fly's page, never here:
   - Deepgram: https://fly.io/dashboard/your-org/sprites/connectors/new?type=deepgram&sprite=ransom-elf
   - Pinecone: https://fly.io/dashboard/your-org/sprites/connectors/new?type=pinecone&sprite=ransom-elf
   - Gemini: https://fly.io/dashboard/your-org/sprites/connectors/new?type=gemini&sprite=ransom-elf
5. Say whether a card is added to Fly, and whether to keep or hide your commit email.
6. Try the room on a real phone: model, smooth or choppy, sound.

## VOICE SAMPLES AND NIBS LINES
None. Part 2 did not run.

## QUESTIONS FOR REVIEWER
1. Is a Sprite restoring its own disk acceptable, given that nothing secret is on it and VAULT is untouched? If not, the gate cannot pass on Sprites.
2. Should VAULT limit requests per visitor before ELF goes public, to protect QUIT from the cost problem?

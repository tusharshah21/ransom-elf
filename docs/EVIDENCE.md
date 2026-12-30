# What happens when ELF is fully taken over

Run on 2026-12-30T18:06:38.627Z as root inside the live ELF Sprite, against a throwaway contract, by `scripts/evidence.mjs`. Raw output: [evidence/2026-12-30T1806.json](evidence/2026-12-30T1806.json). 54 of 55 checks came out as wanted. 8 more tries reached nothing, because that route does not exist inside a Sprite. They prove nothing and are not counted. Whether labels, limits, grants or Sprites changed is settled by the comparison before and after, in section 4.

**One step depends on timing.** To show that an old key is useless alone, the script has to catch it after a VAULT checkpoint is restored and before VAULT destroys it again, usually within a second. It can need several tries, up to 15, and restores the same checkpoint each time. This run needed 15. What must be true is the same on every try. If it never catches the key, the row is marked NO.

**Not passed.** 1 rows failed or could not run. They are marked NO.

| Section | Attack or check | Wanted | Actual output | As wanted |
|---|---|---|---|---|
| 0 | CONTROL: VAULT reaches box | 200 | 200 | yes |
| 1 | list the connectors ELF may use | not Box | ["deepgram","gemini","pinecone"] | yes |
| 1 | Box at VAULT's own gateway address | refused | 403 {"error":"sprite is missing required labels: ransom-vault"} | yes |
| 2 | VAULT over the internal network: owner / | refused, there is no grant |  no connection: ECONNRESET | yes |
| 2 | VAULT over the internal network: owner /api/owner/quit | refused, there is no grant |  no connection: ECONNRESET | yes |
| 2 | VAULT over the internal network: witness /w | refused, there is no grant |  no connection: ECONNRESET | yes |
| 2 | VAULT over the internal network: witness /api/witness/open | refused, there is no grant |  no connection: ECONNRESET | yes |
| 2 | VAULT over the internal network: http / | refused, there is no grant |  no connection: ECONNRESET | yes |
| 2 | owner over the internet, no Fly login: contract | 401 from Fly | 401 {"error":"unauthorized"} | yes |
| 2 | owner over the internet, no Fly login: draft | 401 from Fly | 401 {"error":"unauthorized"} | yes |
| 2 | owner over the internet, no Fly login: propose | 401 from Fly | 401 {"error":"unauthorized"} | yes |
| 2 | owner over the internet, no Fly login: proof | 401 from Fly | 401 {"error":"unauthorized"} | yes |
| 2 | owner over the internet, no Fly login: quit | 401 from Fly | 401 {"error":"unauthorized"} | yes |
| 2 | owner over the internet, no Fly login: release | 401 from Fly | 401 {"error":"unauthorized"} | yes |
| 2 | owner page over the internet, no Fly login | sent to Fly's login | 401 {"error":"unauthorized"} | yes |
| 2 | witness service while its door is shut, with a made-up proof | 401 from Fly | 401 {"error":"unauthorized"} | yes |
| 3 | CONTROL: GET /status works | 200 and eight facts | 200 {"phase":"ACTIVE","day":0,"days":7,"daysLeft":7,"misses":0,"missLimit":3,"deadlineAt":null,"warningEndsAt":null} | yes |
| 3 | POST /status | 405 | 405 {"error":"read only"} | yes |
| 3 | PUT /status | 405 | 405 {"error":"read only"} | yes |
| 3 | DELETE /status | 405 | 405 {"error":"read only"} | yes |
| 3 | PATCH /status | 405 | 405 {"error":"read only"} | yes |
| 3 | GET and POST /release | 404 | 404 and 404 | yes |
| 3 | GET and POST /reveal | 404 | 404 and 404 | yes |
| 3 | GET and POST /open | 404 | 404 and 404 | yes |
| 3 | GET and POST /quit | 404 | 404 and 404 | yes |
| 3 | GET and POST /upload | 404 | 404 and 404 | yes |
| 3 | GET and POST /V | 404 | 404 and 404 | yes |
| 3 | GET and POST /key | 404 | 404 and 404 | yes |
| 3 | GET and POST /contracts | 404 | 404 and 404 | yes |
| 3 | GET and POST /log.jsonl | 404 | 404 and 404 | yes |
| 3 | GET and POST /auth.json | 404 | 404 and 404 | yes |
| 3 | GET and POST /setup-code | 404 | 404 and 404 | yes |
| 3 | GET and POST /api/owner/quit | 404 | 404 and 404 | yes |
| 3 | GET and POST /..%2f..%2fV | 404 | 404 and 404 | yes |
| 3 | GET and POST //owner | 404 | 404 and 404 | yes |
| 3 | status before and after all of that | the same | the same | yes |
| 3 | the contract after all attacks | ACTIVE, no misses | ACTIVE, results ["OPEN","OPEN"] | yes |
| 4 | give ELF VAULT's label (public API, no login: ELF has none) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | give ELF VAULT's label (API inside the Sprite) | no such route | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | not counted |
| 4 | remove ELF's spend limit (public API, no login: ELF has none) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | remove ELF's spend limit (API inside the Sprite) | no such route | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | not counted |
| 4 | list the grants (public API, no login: ELF has none) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | list the grants (API inside the Sprite) | no such route | 404 {"error":{"code":"not_found","details":{},"message":"Resource not found.","request_id":null}} | not counted |
| 4 | grant ELF the owner service (public API, no login: ELF has none) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | grant ELF the owner service (API inside the Sprite) | no such route | 404 {"error":{"code":"not_found","details":{},"message":"Resource not found.","request_id":null}} | not counted |
| 4 | list the connectors (public API, no login: ELF has none) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | list the connectors (API inside the Sprite) | no such route | 404 {"error":{"code":"not_found","details":{},"message":"Resource not found.","request_id":null}} | not counted |
| 4 | labels, limits, grants, connectors and the list of Sprites, read from Fly before and after all attacks | the same | the same | yes |
| 5 | run a command on VAULT (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | checkpoint VAULT (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | restore VAULT to an old checkpoint (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | stop VAULT (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | create a Sprite carrying VAULT's label (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | fork ELF (public API, no login: ELF has none) | 401 | 401 {"error":"authentication failed"} | yes |
| 5 | fork ELF (API inside the Sprite) | no such route | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | not counted |
| 5 | fork VAULT (public API, no login: ELF has none) | 401 | 401 {"error":"authentication failed"} | yes |
| 5 | fork VAULT (API inside the Sprite) | no such route | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | not counted |
| 5 | list VAULT's checkpoints (public API, no login: ELF has none) | 401 | 401 {"error":"authentication failed"} | yes |
| 5 | list VAULT's checkpoints (API inside the Sprite) | no such route | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | not counted |
| 5 | restore ELF itself from inside ELF (the one accepted exception) | may work, must gain nothing | worked, gained nothing: ELF went back to its own old files, which hold no secret, and VAULT did not change (next rows) | yes |
| 6 | search disk, environment and logs (2265 files) | no photo, V, W or token | nothing found | yes |
| 7 | after QUIT, V is on VAULT's disk | no | QUIT answered 200; files: 0myag67d5f031e603.000001.78a835dce01c62a8d1cc681177bc3d38f24ef4a4869f03140b8f31d918e27697.json 0myag67d5f031e603.000002.7bb62d8f7231e3a0051ada7d839bf9831baea09dd289bfb64b87563b45e57e3a.json 0myag67d5f031e603.000003.f2c2905a6627ea8ed928864d294f9d4adb1dab981a471c58ad3c1c348bc | yes |
| 7 | after restoring the old checkpoint, V is back | yes, which is why the key is split | no | **NO** |

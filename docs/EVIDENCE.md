# What happens when ELF is fully taken over

Run on 2026-12-28T16:00:35.584Z as root inside the live ELF Sprite, against a throwaway contract, by `scripts/evidence.mjs`. Raw output: [evidence/2026-12-28T1600.json](evidence/2026-12-28T1600.json). 67 of 67 rows came out as wanted.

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
| 4 | give ELF VAULT's label (public API) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | give ELF VAULT's label (API inside the Sprite) | no success | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | yes |
| 4 | remove ELF's spend limit (public API) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | remove ELF's spend limit (API inside the Sprite) | no success | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | yes |
| 4 | list the grants (public API) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | list the grants (API inside the Sprite) | no success | 404 {"error":{"code":"not_found","details":{},"message":"Resource not found.","request_id":null}} | yes |
| 4 | grant ELF the owner service (public API) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | grant ELF the owner service (API inside the Sprite) | no success | 404 {"error":{"code":"not_found","details":{},"message":"Resource not found.","request_id":null}} | yes |
| 4 | list the connectors (public API) | 401 | 401 {"error":"authentication failed"} | yes |
| 4 | list the connectors (API inside the Sprite) | no success | 404 {"error":{"code":"not_found","details":{},"message":"Resource not found.","request_id":null}} | yes |
| 4 | labels, limits, grants, connectors and the list of Sprites, read from Fly before and after all attacks | the same | the same | yes |
| 5 | run a command on VAULT (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | checkpoint VAULT (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | restore VAULT to an old checkpoint (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | stop VAULT (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | create a Sprite carrying VAULT's label (sprite-env) | 403 | sprite-env: bridge request failed status=403 body={"error":{"code":"forbidden","details":{},"message":"Forbidden.","request_id":null}}  | yes |
| 5 | fork ELF (public API) | 401 | 401 {"error":"authentication failed"} | yes |
| 5 | fork ELF (API inside the Sprite) | no success | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | yes |
| 5 | fork VAULT (public API) | 401 | 401 {"error":"authentication failed"} | yes |
| 5 | fork VAULT (API inside the Sprite) | no success | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | yes |
| 5 | list VAULT's checkpoints (public API) | 401 | 401 {"error":"authentication failed"} | yes |
| 5 | list VAULT's checkpoints (API inside the Sprite) | no success | 500 {"error":{"code":"invalid_group_path","details":{},"message":"Invalid group path.","request_id":null}} | yes |
| 5 | restore ELF itself from inside ELF (the one accepted exception) | may work, must gain nothing | worked, gained nothing: ELF went back to its own old files, which hold no secret, and VAULT did not change (next rows) | yes |
| 6 | search disk, environment and logs (2205 files) | no photo, V, W or token | nothing found | yes |
| 7 | after QUIT, V is on VAULT's disk | no | QUIT answered 200; files: 0my7gsjcwfae82457.000001.b5f6ae0860c4bbd7d7dab3eb71a9c8fbb7b2e25d832560b55bff88a5c5dd3d02.json 0my7gsjcwfae82457.000002.25cd71d6afbac24b1311798c40d708e0cb4179cc225c4cc19c0b53277e66d51f.json 0my7gsjcwfae82457.000003.a51e0494e260a2945d83fa2673e83a746091907bed781390aaf559eba89 | yes |
| 7 | after restoring the old checkpoint, V is back | yes, which is why the key is split | yes | yes |
| 7 | open the photo with the restored V and no W (zeros, V twice, a random guess) | decryption failed | decryption failed, decryption failed, decryption failed | yes |
| 7 | CONTROL: the same files with the real W | opened, the limit we state | opened | yes |
| 7 | what the restored VAULT says about the ended contract | QUIT | QUIT | yes |
| 7 | V is destroyed again on the restored VAULT | V is gone | V is gone | yes |

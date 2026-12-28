#!/bin/sh
# Destroys V without VAULT's program. See docs/EMERGENCY-QUIT.md. VAULT sees V.destroyed at its next start and records the ending in Box.
cd "${1:-/home/sprite/data}/contracts" || exit 1
for d in */; do [ -d "$d" ] || continue; : > "$d/V.destroyed"; if [ -f "$d/V" ]; then head -c 32 /dev/urandom > "$d/V"; sync; rm -f "$d/V"; fi; done
if ls */V >/dev/null 2>&1; then echo "V IS STILL THERE"; exit 1; fi; echo "V is gone"

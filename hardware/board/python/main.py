"""RANSOM ELF, the body on an Arduino UNO Q: all of the thinking. The sketch only shows what this sends.

It follows a PRETEND demo session on your own computer (hardware/desk.mjs). It never sees a real contract and it never talks to VAULT.
The 5x7 letters are from Tushar Shah's Nishi Daak (github.com/tusharshah21/Nishi-Daak).
"""
import json, queue, random, sys, threading, time, urllib.error, urllib.request

CODE = ""  # <- the eight characters shown on the demo page. Then press Run.
ELF = ""  # <- the address that node hardware/desk.mjs prints, for example http://192.168.1.20:5305

COLS, ROWS = 13, 8
CHECK, FILM, FILM_MAX = 300, 5, 600  # seconds. Each check can wake ELF and cost money, so five minutes is normal and filming ends by itself
RETRY, OLD, HOLD = 30, 660, 1.0  # OLD: longer than the page's five minutes plus ours
SCROLL = 0.08  # seconds per column. Raise it if the letters smear on the real lights

THREATS = [  # about excuses, never about the person
    "THE DOG DENIES IT.", "TOMORROW IS NOT A PLAN.", "THE SOFA IS A SUSPECT.", "THE WEATHER HAS AN ALIBI.", "TICK. TOCK.", "THAT EXCUSE HAS MOTH HOLES.",
    "ONE PATCH PER EXCUSE.", "I KNIT FASTER THAN YOU FIB.", "A SOCK TOLD ME A BETTER ONE.", "EXCUSE REJECTED. NEXT.", "MIDNIGHT HAS NO SNOOZE.", "THE PHOTO SAYS HURRY.",
]
PLAIN = {"nocode": "NO CODE", "asking": "ASKING", "gone": "NO DEMO", "offline": "NO ANSWER", "old": "OLD NEWS", "ending": "ENDING", "notsent": "NOT SENT", "asked": "ASKED", "QUIT": "ENDED", "RELEASED": "SET FREE", "REVEALED": "OVER"}

GLYPHS = " !.?0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
FONT = bytes.fromhex("0000000000 00005f0000 0060600000 0201510906 3e5149453e 00427f4000 4261514946 2141454b31 1814127f10 2745454539 3c4a494930 0171090503 3649494936 064949291e 7e1111117e 7f49494936 3e41414122 7f4141221c 7f49494941 7f09090901 3e4149497a 7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f020c027f 7f0408107f 3e4141413e 7f09090906 3e4151215e 7f09192946 4649494931 01017f0101 3f4040403f 1f2040201f 3f4038403f 6314081463 0708700807 6151494543")  # five columns a letter, bit 0 at the top


def eyes(lid="open", dx=0, dy=0, light=5):
    """Two eyes of 6 by 6 with one dark column between them. dx, dy move both pupils, and lid is open, glare, shifty or shut."""
    f = bytearray(COLS * ROWS)
    if lid == "shut":
        for c in range(6):
            r = 4 if c in (0, 5) else 5
            f[r * COLS + c] = f[r * COLS + 7 + c] = light
        return f
    for r in range(6):
        for c in range(6):
            on = not (r in (0, 5) and c in (0, 5))
            if lid == "shifty": on = on and r >= 2
            if lid == "glare": on = on and c <= 1 + r * 2  # c counts from the outside, so the lids drop towards the nose
            if on: f[(r + 1) * COLS + c] = f[(r + 1) * COLS + 12 - c] = light
    for r in (3 + dy, 4 + dy):
        for c in (2 + dx, 3 + dx): f[r * COLS + c] = f[r * COLS + 7 + c] = 0
    return f


def text(words, shift):
    """Words that came in from the right and have moved shift columns. None when they have left."""
    if shift > COLS + len(words) * 6: return None
    f = bytearray(COLS * ROWS)
    for i, ch in enumerate(words):
        g = max(0, GLYPHS.find(ch)) * 5
        for c in range(5):
            x = COLS - shift + i * 6 + c
            if 0 <= x < COLS:
                for r in range(7):
                    if FONT[g + c] >> r & 1: f[r * COLS + x] = 7
    return f


def clean(v):
    """The answer from ELF, or None. It is data from the network, so every field is checked."""
    whole = lambda x, top: type(x) is int and 0 <= x <= top
    if not isinstance(v, dict) or v.get("phase") not in ("ACTIVE", "FINAL_WARNING", "RELEASED", "REVEALED", "QUIT") or v.get("mood") not in ("idle", "glare", "shifty", "quiet"): return None
    if not (whole(v.get("day"), 31) and whole(v.get("days"), 30) and whole(v.get("misses"), 30) and whole(v.get("age"), 86400) and (v.get("left") is None or whole(v.get("left"), 90000))): return None
    return v


class Body:
    """No network, no clock and no lights in here: the time always arrives as an argument, so all of it can be tested."""

    def __init__(self, code):
        self.code, self.state, self.at, self.trouble, self.next, self.busy = code, None, 0, "asking", 0, False
        self.film_from = self.held = self.seen = self.said_at = None
        self.said, self.fresh, self.turn, self.end, self.tries, self.name, self.since, self.retries = "", False, 0, "", 0, "", 0, 0

    # ---------- talking to ELF ----------
    def job(self, now):
        """What to ask ELF now: 'look', 'end' or nothing."""
        if not self.code or self.busy or now < self.next: return None
        self.busy = True
        return "end" if self.end == "ending" else "look"

    def answer(self, now, job, status, v):
        """status is the HTTP code, or 0 when nobody answered."""
        self.busy = False
        if status == 404:
            self.state, self.trouble, self.end, self.next = None, "gone", "", float("inf")  # stop asking: a forgotten board must not keep ELF awake
        elif job == "end":
            self.tries += 1
            if status == 200: self.end, self.next = "asked" if isinstance(v, dict) and v.get("ok") is True else "", now + FILM
            elif self.tries >= 10: self.end, self.next = "notsent", now + CHECK
            else: self.next = now + FILM
        elif status == 200 and clean(v):
            self.state, self.at, self.trouble, self.fresh, self.next = v, now, "", True, now + self.wait(now, v.get("next"))
            self.retries = 0
            if self.end == "notsent" or v["phase"] not in ("ACTIVE", "FINAL_WARNING"): self.end = ""
        else:
            self.trouble, self.retries = "offline", self.retries + 1
            self.next = now + (RETRY if self.retries <= 3 else CHECK)
        if job == "look" and self.end == "ending": self.next = now  # the button was held while we were asking

    def wait(self, now, asked):
        """ELF may ask for the filming speed. This side counts too: ten minutes in all, then it is over until the app is started again."""
        if asked != FILM: return CHECK
        if self.film_from is None: self.film_from = now
        return FILM if now - self.film_from < FILM_MAX else CHECK

    # ---------- the button ----------
    def pressed(self, now):
        """The sketch reports ten times a second while the button is down. A second of that without a gap ends the demo."""
        if self.seen is None or now - self.seen > 0.35: self.held = now
        self.seen = now
        if self.held is not None and now - self.held >= HOLD and self.view(now) in ("live", "quiet", "old", "offline", "notsent") and self.state and self.state["phase"] in ("ACTIVE", "FINAL_WARNING"):
            self.end, self.tries, self.next, self.held = "ending", 0, now, None

    # ---------- what to show ----------
    def left(self, now):
        s = self.state
        return None if not s or s["left"] is None else s["left"] - (now - self.at)

    def view(self, now):
        s = self.state
        if not self.code: return "nocode"
        if self.end: return self.end
        if self.trouble: return self.trouble
        if s["phase"] not in ("ACTIVE", "FINAL_WARNING"): return s["phase"]
        if now - self.at + s["age"] > OLD or (self.left(now) is not None and self.left(now) <= 0): return "old"  # midnight passed and nobody has told us what happened
        return "quiet" if s["mood"] == "quiet" else "live"

    def red(self, now):
        """Never more than three flashes a second."""
        left = self.left(now)
        if self.view(now) != "live" or left is None: return False
        beat = 4 if left > 6 * 3600 else 2 if left > 3600 else 1 if left > 600 else 0.7 if left > 60 else 0.4
        return now % beat < min(0.2, beat / 2)

    def frame(self, now):
        """104 brightness values and the red LED."""
        view = self.view(now)
        if view != self.name: self.name, self.since, self.said, self.said_at = view, now, "", None
        return bytes(self.picture(now, view)) + bytes([self.red(now)])

    def picture(self, now, view):
        t = now - self.since
        if view in PLAIN:  # shut eyes and one plain word, no jokes
            word = PLAIN[view]
            length = (COLS + len(word) * 6 + 1) * SCROLL
            return text(word, int((t % (length + 4)) / SCROLL)) or eyes("shut", light=2)
        dice = random.Random(int(now / 2))
        blink = dice.random() < 0.4 and now % 2 < 0.15
        if view == "quiet": return eyes("shut" if blink else "open", light=2)
        # a threat only follows a fresh answer, so an old session never teases anybody
        if self.fresh:
            self.fresh = False
            if self.said_at is None or now - self.said_at > 25:
                s, self.turn = self.state, self.turn + 1
                facts = "FINAL WARNING." if s["phase"] == "FINAL_WARNING" else f"DAY {s['day']} OF {s['days']}. COAL {s['misses']}."
                self.said, self.said_at = facts if self.turn % 2 == 0 else THREATS[self.turn // 2 % len(THREATS)], now + 2  # look first, then speak
        if self.said and now >= self.said_at:
            f = text(self.said, int((now - self.said_at) / SCROLL))
            if f: return f
            self.said = ""
        if blink: return eyes("shut")
        mood = self.state["mood"]
        if mood == "glare": return eyes("glare", 0, 1)
        if mood == "shifty": return eyes("shifty", 1 if int(now / 1.2) % 2 else -1, 1)  # one row lower, so the lid stays whole above the pupils
        return eyes("open", dice.choice((-1, 0, 0, 1)), dice.choice((-1, 0, 0)))


def ask(address, job, code):
    """One small POST. The code travels in the body, so it is not in any address or log."""
    r = urllib.request.Request(address + "/api/board", json.dumps({"do": job, "code": code}).encode(), {"content-type": "application/json"})
    try:
        with urllib.request.urlopen(r, timeout=20) as a: return a.status, json.loads(a.read(1000))
    except urllib.error.HTTPError as e: return e.code, None
    except Exception: return 0, None


def runner(body, address, show, presses):
    """One step of the main loop. The network has its own thread, so a slow answer never freezes his eyes."""
    answers, last = queue.Queue(), [b"", 0.0, ""]

    def step():
        now = time.monotonic()
        while not presses.empty(): presses.get(); body.pressed(now)
        while not answers.empty(): body.answer(now, *answers.get())
        job = body.job(now)
        if job: threading.Thread(target=lambda: answers.put((job, *ask(address, job, body.code))), daemon=True).start()
        f = body.frame(now)
        if body.name != last[2]: last[2] = body.name; print("NIBS:", body.name, file=sys.stderr, flush=True)
        if f != last[0] or now - last[1] >= 1: last[0], last[1] = f, now; show(f)
        time.sleep(0.04)
    return step


def main():
    presses = queue.Queue()
    if "--sim" in sys.argv:  # the simulator draws the frames and sends a line for every press
        address, code = sys.argv[-2:]
        body = Body(code)
        step = runner(body, address, lambda f: print("".join(map(str, f)), body.name, flush=True), presses)
        def keys():
            for _ in sys.stdin: presses.put(1)
        threading.Thread(target=keys, daemon=True).start()
        while True: step()
    from arduino.app_utils import App, Bridge
    Bridge.provide("pressed", lambda n: presses.put(n))
    App.run(user_loop=runner(Body(CODE.strip().upper()), ELF, lambda f: Bridge.notify("draw", f), presses))


if __name__ == "__main__": main()

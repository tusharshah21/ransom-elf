# The board's own logic, with a pretend clock. Run by hardware/board.test.ts, or: python hardware/test_board.py
import pathlib, sys, unittest
sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).parent / "board" / "python"))
import main as m

def told(**k): return {"phase": "ACTIVE", "day": 2, "days": 7, "misses": 1, "left": 40000, "mood": "idle", "age": 0, "next": 300, **k}
def body(now=0, **k):
    b = m.Body("BCDFGHJK"); assert b.job(now) == "look"; b.answer(now, "look", 200, told(**k)); return b
def hold(b, now, seconds=1.05):
    for i in range(int(seconds * 10) + 1): b.pressed(now + i / 10)

class Board(unittest.TestCase):
    def test_frames(self):
        for f in (m.eyes(), m.eyes("glare", 0, 1), m.eyes("shifty", 1), m.eyes("shut"), m.text("A1", 9)):
            self.assertEqual(len(f), 104); self.assertTrue(all(0 <= x <= 7 for x in f))
        for f in (m.eyes(), m.eyes("glare", 0, 1), m.eyes("shut")):
            for r in range(8): self.assertEqual(list(f[r*13:r*13+13]), list(f[r*13:r*13+13])[::-1], "both eyes match")
        self.assertEqual(sum(1 for x in m.eyes()[:7*13] if x), 56, "two eyes of 32 lights with 4 dark in each pupil")
        self.assertIsNone(m.text("HI", 26))
        for w in m.THREATS + list(m.PLAIN.values()): self.assertTrue(all(c in m.GLYPHS for c in w), w)
    def test_states_are_never_invented(self):
        self.assertEqual(m.Body("").view(0), "nocode"); self.assertIsNone(m.Body("").job(0)); self.assertEqual(m.Body("X").view(0), "asking")
        b = body(); self.assertEqual(b.view(10), "live"); self.assertEqual(b.view(660), "live"); self.assertEqual(b.view(661), "old")
        self.assertEqual(body(age=600).view(61), "old"); self.assertEqual(body(left=30).view(31), "old", "midnight passed and nobody said what happened")
        for bad in (None, [], told(phase="ARMED"), told(day="2"), told(left=-1), told(mood="hello"), told(misses=True)):
            b = body(); b.busy = True; b.answer(5, "look", 200, bad); self.assertEqual(b.view(5), "offline")
        for p in ("RELEASED", "REVEALED", "QUIT"):
            b = body(phase=p); self.assertEqual(b.view(1), p); self.assertFalse(any(b.red(i / 10) for i in range(100)))
        b = body(); b.busy = True; b.answer(5, "look", 404, None); self.assertEqual(b.view(5), "gone"); self.assertIsNone(b.job(1e9), "a forgotten board stops asking")
    def test_checks_are_far_apart(self):
        b = body(); self.assertIsNone(b.job(299)); self.assertEqual(b.job(300), "look"); self.assertIsNone(b.job(301), "one question at a time")
        gaps, now = [], 300
        for _ in range(5): b.answer(now, "look", 0, None); gaps.append(b.next - now); now = b.next; b.job(now)
        self.assertEqual(gaps, [30, 30, 30, 300, 300])
    def test_filming_ends_by_itself(self):
        b, now, looks = body(next=5), 0, 0
        while now < 3600:
            now += 1
            if b.job(now): looks += 1; b.answer(now, "look", 200, told(next=5))  # ELF keeps asking for speed; the board stops anyway
        self.assertLessEqual(looks, 120 + 11); self.assertGreaterEqual(looks, 120); self.assertEqual(b.next % 1, 0); self.assertGreaterEqual(b.wait(now, 5), 300)
        self.assertEqual(body(next=1).next, 300, "only the one agreed speed")
    def test_quiet_and_threats(self):
        def words(b, a, z): return any(max(b.picture(t / 10, b.view(t / 10))) == 7 for t in range(int(a * 10), int(z * 10)))
        b = body(); b.frame(0); self.assertTrue(words(b, 0, 30)); self.assertFalse(words(b, 30, 299), "one line for each fresh answer, then only eyes")
        b = body(mood="quiet"); self.assertFalse(words(b, 0, 60)); self.assertFalse(any(b.red(i / 10) for i in range(100)))
        b = body(); b.frame(0); b.frame(5); b.busy = True; b.answer(5.1, "look", 200, told(mood="quiet")); self.assertLessEqual(max(b.frame(5.2)[:104]), 2, "it stops in the middle of a word")
    def test_red_light(self):
        def flashes(left):
            b = body(left=left); on = [b.red(i / 100) for i in range(800)]; return sum(1 for x, y in zip(on, on[1:]) if y and not x) / 8
        n = [flashes(s) for s in (80000, 7000, 3000, 500, 50)]; self.assertEqual(n, sorted(n)); self.assertLess(n[0], n[-1]); self.assertLessEqual(n[-1], 3, "safe for people who react to flashing")
    def test_button(self):
        b = body(); hold(b, 10, 0.5); self.assertEqual(b.view(10.5), "live")
        for i in range(20): b.pressed(20 + i * 0.5)
        self.assertEqual(b.view(30), "live", "taps do not add up")
        hold(b, 40); self.assertEqual(b.view(41.1), "ending"); self.assertEqual(b.job(41.1), "end"); b.answer(41.2, "end", 200, {"ok": True}); self.assertEqual(b.view(42), "asked")
        self.assertEqual(b.job(47), "look"); b.answer(47, "look", 200, told()); self.assertEqual(b.view(48), "asked", "still running until the page says so")
        b.busy = True; b.answer(50, "look", 200, told(phase="QUIT")); self.assertEqual(b.view(50), "QUIT")
        b = body(); hold(b, 10); now = 11.1
        while b.view(now) == "ending":
            if b.job(now): b.answer(now, "end", 0, None)
            now += 1
        self.assertEqual(b.view(now), "notsent")
        b = body(); self.assertEqual(b.job(300), "look"); hold(b, 300); b.answer(302, "look", 200, told()); self.assertEqual(b.job(302), "end", "held during a check")
        b = m.Body("X"); hold(b, 0); self.assertEqual(b.end, "", "nothing to end")

if __name__ == "__main__": unittest.main()

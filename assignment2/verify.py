import json
from collections import Counter
from pathlib import Path

rows = json.loads(Path("clean.json").read_text())
assert len(rows) == len({r["id"] for r in rows}) == 599
assert all(r["day"].startswith("2026-01-") for r in rows)
counts, missed, seen, minutes = Counter(), Counter(), Counter(), Counter()
for r in rows:
    counts[r["ref"]] += 1
    if r["status"] == "missed":
        missed[r["ref"]] += 1
    else:
        seen[r["slot"]] += 1
        minutes[r["slot"]] += r["minutes"]
assert counts == {1:200, 2:200, 3:199}
assert missed == {1:24, 2:49, 3:34}
assert seen == {"AM":246, "PM":246}
assert minutes == {"AM":5680, "PM":6590}
assert sum(missed.values()) + sum(seen.values()) == len(rows)
assert sum(minutes.values()) == 12270
print("Verified 599 visits, 107 missed, 492 seen and 12,270 attended booking minutes.")

"""Independently check the January order results using Python 3."""
import json
from pathlib import Path
from collections import Counter

orders = json.loads(Path("clean.json").read_text())
assert len(orders) == len({o["id"] for o in orders}) == 119
assert Counter(o["status"] for o in orders) == {"paid":95, "returned":24}
paid = [o for o in orders if o["status"] == "paid"]
bulk = sorted((o for o in paid if o["item"]["qty"] == 3),
              key=lambda o: (o["day"], -o["id"]), reverse=True)
assert [o["id"] for o in bulk[:3]] == [90, 89, 88]
total = 0
for ref, city, expected in [(1,"Mumbai",(32,62,75200)), (2,"Pune",(32,62,74400)),
                            (3,"Delhi",(31,63,75200))]:
    lines = [o["item"] for o in paid if o["ref"] == ref]
    units = sum(x["qty"] for x in lines)
    amount = sum(x["price"] * x["qty"] for x in lines)
    assert (len(lines), units, amount) == expected
    total += amount
    print(city, len(lines), units, amount, round(amount/len(lines),2))
assert total == 224800
print("Verified the top three bulk orders and INR 224,800 in paid sales.")

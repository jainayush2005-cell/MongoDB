# 1. Streetwear orders

How many paid orders remain after validation, and how much did each customer city contribute in January 2026?

## Model and source

Original synthetic exercise data, shareable for coursework. No real customers or external records. Each order contains one product line. The generator cycles 120 positions through three customer IDs and 31 UTC dates. Even zero-based positions get hoodies and odd positions get tees. Quantity changes every six positions, repeating from one to three. Every fifth position starting at zero is returned. Deliberate defects test the checks below.

| Field | Stored type | Meaning and valid values |
|---|---|---|
| customers._id | integer | Customer key, 1 Mumbai, 2 Pune, 3 Delhi |
| customers.city | string | Mumbai, Pune or Delhi |
| orders._id | ObjectId | MongoDB storage key |
| orders.id | integer | Unique positive order number |
| orders.ref | integer | Existing customers._id |
| orders.day | Date | Order day, January 2026 UTC |
| orders.item | document | Single embedded line |
| item.sku | string | tee or hoodie |
| item.price | integer | INR per unit, 800 for tee or 1600 for hoodie |
| item.qty | integer | Units per line, 1–3 |
| orders.status | string | paid or returned |

All values are required. One customer can have many orders. Referencing the customer keeps one city value across purchases. Embedding the line preserves the agreed price with the order. For example, customer {_id:1, city:"Mumbai"} owns order {id:1, ref:1, day:ISODate("2026-01-01"), item:{sku:"hoodie",price:1600,qty:1}, status:"returned"}. See cleaning.txt for stored samples.

## Reading the results

1. Q1 filters on paid status. Of 119 orders, 95 are paid and 24 are returned.
2. Q2 filters to paid three-unit orders, projects the ID, date and product, then sorts newest first with ID as a tie-breaker. Orders 90, 89 and 88 are the latest three. The maximum line value of ₹4,800 is valid for three hoodies.
3. Q3 filters before joining customers. Unwinding gives one buyer per order. Grouping by city sums quantity times unit price. Delhi and Mumbai tie at ₹75,200 with 31 and 32 orders respectively. Pune contributes ₹74,400 from 32 orders. The counts total 95 and sales total ₹224,800. These are paid line values before costs, taxes and shipping. One synthetic customer per city cannot support regional demand estimates.

### Why did two cities tie?

Q4 groups paid orders by customer before the join. This works because each of the three customers maps to exactly one distinct city in this sample. Q3 groups by city after joining, so it would still return one row per city if several customers shared a city. Q4 would then need a second grouping by city.

| City | Paid orders | Units | Paid sales | Sales per paid order |
|---|---:|---:|---:|---:|
| Delhi | 31 | 63 | ₹75,200 | ₹2,425.81 |
| Mumbai | 32 | 62 | ₹75,200 | ₹2,350.00 |
| Pune | 32 | 62 | ₹74,400 | ₹2,325.00 |

Delhi sold one more unit in one fewer order than Mumbai. Dividing ₹75,200 by 31 instead of 32 explains its higher average. Across all three cities, 187 units generated ₹224,800. Dividing that total by 95 gives ₹2,366.32 per paid order. This weights each order equally.

## Evidence by query

Run [queries.js](queries.js) from top to bottom. [results.txt](results.txt) contains the outputs in that order.

[Q1](../screenshots/A1-Q1.png) · [Q2](../screenshots/A1-Q2.png) · [Q3](../screenshots/A1-Q3.png) · [Q4](../screenshots/A1-Q4.png)

## Run and audit

Start a local MongoDB server and open a terminal in this assignment folder. Tested with MongoDB 7.0.14 and mongosh 2.5.0. Preparation replaces customers, raw and orders in bdma_demo_1 and rewrites raw.json and clean.json. Use a disposable local database.

    mongosh --quiet --file prepare.js > cleaning.txt
    mongosh --quiet --file queries.js > results.txt

For an independent check, run `python3 verify.py` in the same folder. It uses the exported records and the Python standard library. Compare [raw rows](raw.json), [clean rows](clean.json) and [audit results](cleaning.txt). The database stores BSON dates. The JSON files are inspection copies with UTC date strings. The generator recreates all parent records and child rows without an external import.

Preparation creates the parent records and raw collection, inserts generated documents and checks the three parent keys and labels. The raw collection stays unchanged. Each audit counts the first failed check per row. The following changes reconcile 123 raw rows to 119 saved rows.

| Check | Action | Rows removed |
|---|---|---:|
| Status and type | Trim and lowercase ID 1, convert reference "2" to integer 2 on ID 2 | 0 |
| Duplicate business ID | Keep the first identical copy of ID 11 | 1 |
| Negative quantity | Reject ID 3 because the true value is unknown | 1 |
| Missing date | Reject ID 902 because January eligibility is unknown | 1 |
| Missing parent | Reject ID 901 with reference 8 | 1 |

All 31 January dates appear after cleaning. All non-null dates passed the month check. The repeated ID 11 is an exact business-record copy. Conflicting records with the same ID would need manual review before applying the same rule. The stored audit reports zero failures in every category. A unique index prevents repeated business IDs. The JSON export omits generated storage IDs and serialises dates as ISO strings. Run prepare.js to preserve BSON dates. Query numbers correspond to [screenshots](../screenshots/).

AI disclosure — OpenAI Codex designed the simulated data, wrote and executed the scripts, checked the analysis and prepared the report and screenshots.

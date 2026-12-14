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

## Run and audit

Start a local MongoDB server and open a terminal in this assignment folder. Tested with MongoDB 7.0.14 and mongosh 2.5.0. Preparation replaces customers, raw and orders in bdma_demo_1 and rewrites clean.json. Use a disposable local database.

    mongosh --quiet --file prepare.js > cleaning.txt
    mongosh --quiet --file queries.js > results.txt



Preparation creates the parent records and raw collection, inserts generated documents and checks the three parent keys and labels. The raw collection stays unchanged. Each audit counts the first failed check per row. The following changes reconcile 123 raw rows to 119 saved rows.

| Check | Action | Rows removed |
|---|---|---:|
| Status and type | Trim and lowercase ID 1, convert reference "2" to integer 2 on ID 2 | 0 |
| Duplicate business ID | Keep the first identical copy of ID 11 | 1 |
| Negative quantity | Reject ID 3 because the true value is unknown | 1 |
| Missing date | Reject ID 902 because January eligibility is unknown | 1 |
| Missing parent | Reject ID 901 with reference 8 | 1 |

All non-null dates passed the month check. The stored audit reports zero failures in every category. A unique index prevents repeated business IDs. The JSON export omits generated storage IDs and serialises dates as ISO strings. Run prepare.js to preserve BSON dates. Query numbers correspond to [screenshots](../screenshots/).

AI disclosure — OpenAI Codex designed the simulated data, wrote and executed the scripts, checked the analysis and prepared the report and screenshots.

# 2. Clinic appointments

## Data and coverage

Original synthetic exercise data, shareable for coursework. Each visit is one scheduled appointment in January 2026 with a final outcome. No patient identifiers or external records are used. Three clinics each have many visits linked through ref. Keeping the area in clinics avoids repeating it on each visit. The visit stores its own planned duration.

The generator cycles 600 zero-based positions i through January dates and three clinics. The shift alternates every three rows and minutes cycle through 10, 20, 30 and 40. A visit is missed when (37 × i) modulo 101 is below 12, 25 or 17 for East, West or Central respectively. These design choices create differences for practice. They cannot establish real clinic performance.

| Field | Type | Required meaning and values |
|---|---|---|
| clinics._id | integer | Site key, 1 East, 2 West, 3 Central |
| clinics.area | string | East, West or Central |
| visits._id | ObjectId | MongoDB storage key |
| visits.id | integer | Unique positive booking number |
| visits.ref | integer | Existing clinics._id |
| visits.day | Date | Scheduled day in January 2026 UTC |
| visits.slot | string | AM morning or PM afternoon |
| visits.minutes | integer | Planned duration, 10, 20, 30 or 40 minutes |
| visits.status | string | seen for attended or missed for absent |

No missing values are valid. Forty minutes is the longest planned appointment and is retained. See cleaning.txt for sample records.

## Problem 1. Where should the operations manager pilot reminders?

Q1 counts all 599 valid January bookings. Q2 filters to that month before grouping by ref. Counting all bookings and conditionally counting missed statuses preserves the denominator. A floor of 100 bookings limits the effect of reclassifying one visit to at most one percentage point. All three sites qualify. The pipeline joins the grouped results to clinic names and ranks by 100 × missed / bookings.

| Area | Missed | Booked | Missed share |
|---|---:|---:|---:|
| West | 49 | 200 | 24.50% |
| Central | 34 | 199 | 17.09% |
| East | 24 | 200 | 12.00% |

West has the largest missed count and exceeds East by 12.5 percentage points. In this scenario, start a randomised reminder pilot at West and compare missed shares against usual practice. The records contain no reminder history or reasons for absence, so the expected effect is unknown.

## Problem 2. Which shift should the scheduling lead review for extra cover?

Q3 selects January visits marked seen before grouping by slot. Summing minutes measures scheduled workload for attendees across all sites. Sorting by total minutes puts the heavier shift first. This is an absolute workload comparison, so no rate threshold applies.

| Shift | Attended | Scheduled minutes | Minutes per attendee |
|---|---:|---:|---:|
| PM | 246 | 6,590 | 26.79 |
| AM | 246 | 5,680 | 23.09 |

Equal counts conceal 910 extra PM minutes over the month, or 15 hours 10 minutes. Review afternoon rosters first and collect actual consultation lengths, staffing and wait times before changing shifts. Planned minutes cannot establish overtime or a staffing shortage.

## Reconciliation

Q4 groups all saved rows by outcome. The three sites account for 200 + 199 + 200 = 599 bookings and 49 + 34 + 24 = 107 misses. The shifts account for 246 + 246 = 492 attendees, matching 599 − 107. Their 12,270 minutes match Q4's seen total. The 2,700 missed minutes are excluded. Run `python3 verify.py` after preparation to reproduce the check directly from clean.json using Python's standard library.

## Run and audit

Start a local MongoDB server and open a terminal in this assignment folder. Tested with MongoDB 7.0.14 and mongosh 2.5.0. Preparation replaces clinics, raw and visits in bdma_demo_2 and rewrites clean.json. Use a disposable local database.

    mongosh --quiet --file prepare.js > cleaning.txt
    mongosh --quiet --file queries.js > results.txt



Preparation creates the parent records and raw collection, inserts generated documents and checks the three parent keys and labels. The raw collection stays unchanged. Each audit counts the first failed check per row. The following changes reconcile 603 raw rows to 599 saved rows.

| Check | Action | Rows removed |
|---|---|---:|
| Status and type | Trim and lowercase ID 1, convert reference "2" to integer 2 on ID 2 | 0 |
| Duplicate business ID | Keep the first identical copy of ID 11 | 1 |
| Negative duration | Reject ID 3 because the true value is unknown | 1 |
| Missing date | Reject ID 902 because January eligibility is unknown | 1 |
| Missing parent | Reject ID 901 with reference 8 | 1 |

All non-null dates passed the month check. The stored audit reports zero failures in every category. A unique index prevents repeated business IDs. The JSON export omits generated storage IDs and serialises dates as ISO strings. Run prepare.js to preserve BSON dates. Query numbers correspond to [screenshots](../screenshots/).

AI disclosure — OpenAI Codex designed the simulated data, wrote and executed the scripts, checked the analysis and prepared the report and screenshots.

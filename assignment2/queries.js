db = db.getSiblingDB("bdma_demo_2")
// Q1 | January booking count
printjson(db.visits.countDocuments({
  day:{$gte:ISODate("2026-01-01"),$lt:ISODate("2026-02-01")}
}))
// Q2 | Where should reminders be tested?
printjson(db.visits.aggregate([
  {$match:{day:{$gte:ISODate("2026-01-01"),$lt:ISODate("2026-02-01")}}},
  {$group:{_id:"$ref",bookings:{$sum:1},
    missed:{$sum:{$cond:[{$eq:["$status","missed"]},1,0]}}}},
  {$match:{bookings:{$gte:100}}},
  {$lookup:{from:"clinics",localField:"_id",foreignField:"_id",as:"site"}},
  {$unwind:"$site"},
  {$project:{_id:0,area:"$site.area",bookings:1,missed:1,
    pct:{$round:[{$multiply:[100,{$divide:["$missed","$bookings"]}]},2]}}},
  {$sort:{pct:-1,area:1}}
]).toArray())
// Q3 | Which shift carries more booked time for seen patients?
printjson(db.visits.aggregate([
  {$match:{day:{$gte:ISODate("2026-01-01"),$lt:ISODate("2026-02-01")},
    status:"seen"}},
  {$group:{_id:"$slot",seen:{$sum:1},minutes:{$sum:"$minutes"}}},
  {$sort:{minutes:-1,_id:1}}
]).toArray())
// Q4 | Independent totals across all clinics and shifts
printjson(db.visits.aggregate([
  {$group:{_id:"$status",records:{$sum:1},minutes:{$sum:"$minutes"}}},
  {$sort:{_id:1}}
]).toArray())
// Q5 | Does the afternoon workload pattern hold at every site?
printjson(db.visits.aggregate([
  {$match:{status:"seen",
    day:{$gte:ISODate("2026-01-01"),$lt:ISODate("2026-02-01")}}},
  {$group:{_id:"$ref",
    am:{$sum:{$cond:[{$eq:["$slot","AM"]},"$minutes",0]}},
    pm:{$sum:{$cond:[{$eq:["$slot","PM"]},"$minutes",0]}}}},
  {$lookup:{from:"clinics",localField:"_id",foreignField:"_id",as:"site"}},
  {$unwind:"$site"},
  {$project:{_id:0,area:"$site.area",am:1,pm:1,gap:{$subtract:["$pm","$am"]}}},
  {$sort:{gap:-1,area:1}}
]).toArray())

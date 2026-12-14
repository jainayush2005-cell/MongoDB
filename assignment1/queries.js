db = db.getSiblingDB("bdma_demo_1")
// Q1 | Paid orders
printjson(db.orders.countDocuments({status:"paid"}))
// Q2 | Latest paid bulk orders
printjson(db.orders.find(
  {status:"paid","item.qty":3},
  {_id:0,id:1,day:1,"item.sku":1}
).sort({day:-1,id:1}).limit(3).toArray())
// Q3 | Paid sales by customer city
printjson(db.orders.aggregate([
  {$match:{status:"paid"}},
  {$lookup:{from:"customers",localField:"ref",foreignField:"_id",as:"buyer"}},
  {$unwind:"$buyer"},
  {$group:{_id:"$buyer.city",orders:{$sum:1},
    INR:{$sum:{$multiply:["$item.price","$item.qty"]}}}},
  {$sort:{INR:-1,_id:1}}
]).toArray())

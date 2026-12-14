// Run in mongosh from this folder. Rebuilds only these exercise collections.
db = db.getSiblingDB("bdma_demo_2")
const refs = ['East', 'West', 'Central'].map((v,i) => ({_id:i+1, area:v}))
const raw = Array.from({length:600}, (_,i) => ({
  id:i+1, ref:1+i%3, day:new Date(Date.UTC(2026,0,1+i%31)),
  slot:Math.floor(i/3)%2 ? "PM":"AM",
  minutes:10+10*(i%4),
  status:(i*37%101)<[12,25,17][i%3] ? "missed":"seen"

}))
raw.push({...raw[10]}, {...raw[11],id:901,ref:8}, {...raw[12],id:902,day:null})
raw[0].status = " "+raw[0].status.toUpperCase()
raw[1].ref = "2"
raw[2].minutes = -1

for (const name of ["clinics","raw","visits"]) {
  if (db.getCollectionNames().includes(name)) db.getCollection(name).drop()
  db.createCollection(name)
}
db.clinics.insertMany(refs)
db.raw.insertMany(raw)
const parents=db.clinics.find().toArray()
require("assert").strictEqual(parents.length,3)
for (const r of refs) require("assert").strictEqual(db.clinics.countDocuments(r),1)

function audit(rows, label) {
  const ids=new Set(), valid=[]
  const log={rows:rows.length,duplicate:0,missing:0,date:0,type:0,category:0,range:0,orphan:0}
  for(const r of rows){
    if(ids.has(r.id)){log.duplicate++;continue}
    ids.add(r.id)
    if([r.id,r.day,r.ref,r.status,r.minutes,r.slot].some(x=>x==null)){log.missing++;continue}
    if(!(r.day instanceof Date && r.day>=new Date("2026-01-01") && r.day<new Date("2026-02-01"))){log.date++;continue}
    if(!Number.isInteger(r.ref)||!Number.isInteger(r.id)||typeof r.status!=="string"||!Number.isInteger(r.minutes)){log.type++;continue}
    if(!["seen","missed"].includes(r.status)){log.category++;continue}
    if(r.id<1||!(["AM","PM"].includes(r.slot) && [10,20,30,40].includes(r.minutes))){log.range++;continue}
    if(!parents.some(x=>x._id===r.ref)){log.orphan++;continue}
    valid.push(r)
  }
  print(label,JSON.stringify(log))
  return valid
}
const input=db.raw.find().sort({_id:1}).toArray()
audit(input,"Raw")
for(const row of input){
  row.status=row.status.trim().toLowerCase()
  if(row.ref==="2") row.ref=2
}
const clean=audit(input,"Normalised")
db.visits.createIndex({id:1},{unique:true})
db.visits.insertMany(clean)
const saved=db.visits.find().toArray()
require("assert").strictEqual(saved.length,599)
require("assert").strictEqual(audit(saved,"Stored").length,saved.length)
print("Sample parent",JSON.stringify(parents[0]))
print("Sample child",JSON.stringify(saved.find(x=>x.ref===parents[0]._id)))
require("fs").writeFileSync("clean.json",JSON.stringify(saved.map(({_id,...r})=>r).sort((a,b)=>a.id-b.id),null,2))

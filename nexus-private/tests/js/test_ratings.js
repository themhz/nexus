const assert=require('node:assert/strict'),R=require('../../../public_html/ratings');
for(const w of Object.values(R.weights))assert.equal(w.reduce((a,b)=>a+b,0),100);
assert.equal(R.roleOf({hero:'Xal’atath'}),'Ranged Assassin');assert.equal(R.roleOf({hero:'Lúcio'}),'Healer');assert.equal(R.roleOf({hero:'unknown'}),'General');
let s={HeroDamage:100,TeamfightHeroDamage:50,TimeSpentDead:10,ExperienceContribution:100,StructureDamage:50,MercCampCaptures:2,DamageDoneToShrineMinions:20,Healing:0,TimeCCdEnemyHeroes:5,ProtectionGivenToAllies:0,TeamfightDamageTaken:10};
let d={map:'Infernal Shrines',game_seconds:100,players:[{id:1,hero:'Nova',team:1,score:{...s}},{id:2,hero:'Genji',team:2,score:{...s,HeroDamage:50,TimeSpentDead:30}}],deaths:[{seconds:10,victim:2,participants:[1,1,2,999]},{seconds:20,victim:1,participants:[2]}]};
let m=R.build(d);assert.equal(m.rows[0].coverage,100);assert.equal(m.rows[0].credited,1);assert.equal(m.rows[0].opportunities,1);assert.ok(m.rows[0].rating>m.rows[1].rating);assert.equal(R.build({...d,players:d.players.map(p=>({...p,result:1}))}).rows[0].rating,m.rows[0].rating);assert.equal(R.build(d,{1:'Tank'}).rows[0].role,'Tank');
assert.equal(R.build({...d,players:[{id:1,team:1,hero:'Ana',score:{}}]}).rows[0].rating,null);
let absent=R.build({...d,map:'Unknown'}).rows[0];assert.equal(absent.coverage,93);assert.equal(absent.metrics.find(x=>x.key==='objective').points,null);
let zero=R.build({...d,players:d.players.map(p=>({...p,score:{...p.score,HeroDamage:0}}))}).rows[0];assert.equal(zero.metrics.find(x=>x.key==='hero').points,null);
if(process.argv[2]){let data=JSON.parse(require('fs').readFileSync(process.argv[2]));let real=R.build(data);assert.equal(real.rows.length,10);assert.ok(real.rows.every(r=>r.rating!==null&&r.rating>=0&&r.rating<=100));assert.equal(real.objectiveField,'DamageDoneToShrineMinions');console.log(real.rows.sort((a,b)=>b.rating-a.rating).map(r=>[data.players.find(p=>p.id===r.id).hero,r.role,r.rating.toFixed(1),r.coverage,r.credited,r.opportunities]));}
console.log('Rating tests passed');

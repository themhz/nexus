/* Death-based candidate detection. Never infers damage or actual fight boundaries. */
(function(root){
'use strict';
const rules=Object.freeze({gap:15,radius:35,span:45,minDeaths:2,minPlayers:4,aftermath:60});
function build(data){
 const players=new Map((data.players||[]).filter(p=>[1,2].includes(p.team)).map(p=>[p.id,p]));
 const end=Number(data.game_seconds)||0;
 const deaths=(data.deaths||[]).filter(d=>Number.isFinite(d.seconds)&&d.seconds>=0&&d.seconds<=end&&players.has(d.victim));
 const valid=deaths.filter(d=>Number.isFinite(d.x)&&Number.isFinite(d.y)).sort((a,b)=>a.seconds-b.seconds);
 const groups=[];
 for(const d of valid){
  // Complete-link spatial bound avoids chaining distant fights across the map.
  const g=groups.filter(g=>d.seconds-g.at(-1).seconds<=rules.gap&&d.seconds-g[0].seconds<=rules.span&&g.every(e=>Math.hypot(d.x-e.x,d.y-e.y)<=rules.radius)).sort((a,b)=>b.at(-1).seconds-a.at(-1).seconds)[0];
  if(g)g.push(d);else groups.push([d]);
 }
 const fights=[];
 for(const g of groups){
  const members=new Map(), losses={1:0,2:0};
  const member=id=>{if(!members.has(id))members.set(id,{id,team:players.get(id).team,deaths:0,credits:0});return members.get(id);};
  for(const d of g){const victim=member(d.victim);victim.deaths++;losses[victim.team]++;for(const id of new Set(d.participants||[])){if(players.has(id)&&players.get(id).team!==victim.team)member(id).credits++;}}
  if(g.length<rules.minDeaths||members.size<rules.minPlayers||new Set([...members.values()].map(p=>p.team)).size!==2)continue;
  fights.push({start:g[0].seconds,end:g.at(-1).seconds,deaths:g,losses,members:[...members.values()].sort((a,b)=>a.team-b.team||a.id-b.id),winner:losses[1]===losses[2]?null:losses[1]<losses[2]?1:2});
 }
 fights.sort((a,b)=>a.start-b.start||a.end-b.end);
 // Only explicitly credited teams; a structure's killing player is not necessarily a hero.
 const outcomes=[];
 for(const s of data.stat_events||[]){
  if(!Number.isFinite(s.seconds)||s.seconds<0||s.seconds>end)continue;
  const i=Object.fromEntries(s.integers||[]),f=Object.fromEntries(s.fixed||[]),str=Object.fromEntries(s.strings||[]);
  let team=null,kind,label;
  if(s.type==='JungleCampCapture'){kind='Camp';team=f.TeamID;label=str.CampType||s.type;}
  else if(s.type==='TownStructureDeath'){kind='Structure';team=players.get(i.KillingPlayer)?.team;label=str.UnitType||s.type;}
  else if(/Shrine|Tribute|Dragon|Immortal|Webweaver|Objective|Altar|Temple|Beacon|Protector|Payload|Nuke|Zerg|Golem|Chest|Blackheart/i.test(s.type)&&[1,2].includes(i['Winning Team'])&&!/Killed|Death|Init|Spawned|EndOfGame/i.test(s.type)){kind='Objective';team=i['Winning Team'];label=s.type;}
  else continue;
  outcomes.push({time:s.seconds,kind,label,team:[1,2].includes(team)?team:null});
 }
 outcomes.sort((a,b)=>a.time-b.time);
 for(let j=0;j<fights.length;j++){const f=fights[j];f.id=j+1;f.during=outcomes.filter(e=>e.time>=f.start&&e.time<=f.end);f.after=outcomes.filter(e=>e.time>f.end&&e.time<=Math.min(end,f.end+rules.aftermath)&&e.time<(fights[j+1]?.start??Infinity)&&!fights.some(other=>other!==f&&e.time>=other.start&&e.time<=other.end));}
 return {fights,recordedDeaths:deaths.length,locatedDeaths:valid.length,clusteredDeaths:fights.reduce((n,f)=>n+f.deaths.length,0)};
}
const api={build,rules};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NexusTeamfights=api;
})(typeof globalThis!=='undefined'?globalThis:this);

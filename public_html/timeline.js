/* Tracker event playback, not a reconstruction of game simulation. */
(function(root){
'use strict';
function build(data){
 const players=new Map((data.players||[]).map(p=>[p.id,p]));
 const events=[],seen=new Set();
 const start=-Math.max(0,Number(data.gate_seconds)||0),end=Math.max(0,Number(data.game_seconds)||0);
 const valid=t=>Number.isFinite(t)&&t>=start&&t<=end;
 for(const d of data.deaths||[]){if(!valid(d.seconds)||!players.has(d.victim))continue;events.push({time:d.seconds,kind:'Death',team:players.get(d.victim).team,player:d.victim,participants:d.participants||[],x:d.x,y:d.y});}
 for(const s of data.stat_events||[]){
  if(!valid(s.seconds))continue;
  const i=Object.fromEntries(s.integers||[]),f=Object.fromEntries(s.fixed||[]),str=Object.fromEntries(s.strings||[]),p=players.get(i.PlayerID);
  let event={time:s.seconds,team:p?.team??null,player:p?.id??null,label:s.type,details:[...(s.strings||[]),...(s.integers||[]),...(s.fixed||[])]};
  if(s.type==='LevelUp'&&p&&Number.isInteger(i.Level)&&i.Level>0){const key=p.team+':'+i.Level;if(seen.has(key))continue;seen.add(key);event={...event,kind:'Level',level:i.Level};}
  else if(s.type==='TalentChosen'&&p){event={...event,kind:'Talent',talent:str.PurchaseName};}
  else if(s.type==='GatesOpen'){event={...event,kind:'Start'};}
  else if(s.type==='TownStructureDeath'){event={...event,kind:'Structure'};}
  else if(s.type==='PeriodicXPBreakdown'){event={...event,kind:'XP',team:[1,2].includes(i.Team)?i.Team:null,level:i.TeamLevel};}
  else if(s.type==='JungleCampCapture'){event={...event,kind:'Camp',team:[1,2].includes(f.TeamID)?f.TeamID:null};}
  else if(/Shrine|Punisher|Tribute|Dragon|Immortal|Webweaver|Objective|Altar|Temple|Beacon|Protector|Payload|Nuke|Zerg|Golem|Chest|Blackheart/i.test(s.type)&&! /Init|Spawned|EndOfGame/i.test(s.type)){event={...event,kind:'Objective',team:[1,2].includes(i['Winning Team'])?i['Winning Team']:[1,2].includes(i['Owning Team of Punisher'])?i['Owning Team of Punisher']:null};}
  else continue;
  events.push(event);
 }
 events.sort((a,b)=>a.time-b.time);
 return {start,end,events};
}
function snapshot(model,time){
 const teams={1:{deaths:0,level:null,talents:0,camps:0},2:{deaths:0,level:null,talents:0,camps:0}};
 const elapsed=model.events.filter(e=>e.time<=time);
 for(const e of elapsed){const t=teams[e.team];if(!t)continue;if(e.kind==='Death')t.deaths++;if((e.kind==='Level'||e.kind==='XP')&&Number.isInteger(e.level))t.level=Math.max(t.level??0,e.level);if(e.kind==='Talent')t.talents++;if(e.kind==='Camp')t.camps++;}
 return {teams,elapsed};
}
const api={build,snapshot};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NexusTimeline=api;
})(typeof globalThis!=='undefined'?globalThis:this);

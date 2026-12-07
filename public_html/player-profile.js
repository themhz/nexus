/* NEXUS player profile: local, read-only analytics, no external dependencies. */
(function(root){'use strict';
 const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
 function findAccount(accounts,p,replayId){
  if(!p)return null;
  if(p.toon_handle)return accounts.find(a=>a.key==='toon:'+p.toon_handle)||null;
  if(p.battle_tag)return accounts.find(a=>a.key==='tag:'+p.battle_tag.toLowerCase())||null;
  return accounts.find(a=>a.key==='match:'+replayId+':'+p.id)||null;
 }
 function summarize(matches){
  const wins=matches.filter(m=>m.result===1).length,losses=matches.filter(m=>m.result===2).length;
  const metric=k=>{const values=matches.map(m=>m.score?.[k]).filter(valid);return {value:values.length?values.reduce((a,b)=>a+b,0)/values.length:null,n:values.length};};
  const rate=k=>{const rows=matches.filter(m=>valid(m.score?.[k])&&valid(m.seconds)&&m.seconds>0),seconds=rows.reduce((s,m)=>s+m.seconds,0);return {value:seconds?60*rows.reduce((s,m)=>s+m.score[k],0)/seconds:null,n:rows.length};};
  return {games:matches.length,wins,losses,unknown:matches.length-wins-losses,winRate:wins+losses?100*wins/(wins+losses):null,metric,rate};
 }
 function recent(matches){return [...matches].sort((a,b)=>{const x=Date.parse(a.played_at||''),y=Date.parse(b.played_at||'');return (Number.isFinite(y)?y:-Infinity)-(Number.isFinite(x)?x:-Infinity)||0;});}
 function heroes(matches){return [...new Set(matches.map(m=>m.hero))].map(hero=>({hero,...summarize(matches.filter(m=>m.hero===hero))})).sort((a,b)=>b.games-a.games||a.hero.localeCompare(b.hero));}
 // Counts are kill credits, never estimates of damage. One event may credit multiple attackers.
 function tactical(match,player){
  const id=String(player.id), opponents=(match.players||[]).filter(q=>String(q.id)!==id&&q.team!==player.team), byId=new Map(opponents.map(q=>[String(q.id),{player:q,out:0,in:0}]));
  const available=Array.isArray(match.deaths),events=available?match.deaths:[];let ownDeaths=0,enemyDeaths=0,creditedEnemyDeaths=0,ownDeathsWithEnemy=0;
  for(const d of events){const victim=String(d.victim),credit=new Set((Array.isArray(d.participants)?d.participants:[]).map(String));
   if(victim===id){ownDeaths++;let known=false;for(const c of credit){const r=byId.get(c);if(r){r.in++;known=true;}}if(known)ownDeathsWithEnemy++;}
   else if(byId.has(victim)){enemyDeaths++;if(credit.has(id)){byId.get(victim).out++;creditedEnemyDeaths++;}}
  }
  const rows=[...byId.values()].map(r=>({...r,outShare:available&&creditedEnemyDeaths?100*r.out/creditedEnemyDeaths:null,inShare:available&&ownDeaths?100*r.in/ownDeaths:null}));
  const score=player.score||{}, metric=k=>valid(score[k])?score[k]:null;
  const hero=metric('HeroDamage'),siege=metric('SiegeDamage'),base=hero!==null&&siege!==null&&hero+siege>0?hero+siege:null;
  const categories=[['HeroDamage','Enemy heroes'],['SiegeDamage','Siege (overall)'],['MinionDamage','Lane minions'],['StructureDamage','Structures'],['CreepDamage','Mercenaries / creeps'],['SummonDamage','Summoned units']].map(([key,label])=>({key,label,value:metric(key),share:base!==null&&metric(key)!==null?100*metric(key)/base:null}));
  const rank=key=>[...rows].sort((a,b)=>b[key]-a[key]||String(a.player.hero).localeCompare(String(b.player.hero))||String(a.player.id).localeCompare(String(b.player.id)));
  return {available,rows,ownDeaths,enemyDeaths,creditedEnemyDeaths,ownDeathsWithEnemy,outgoing:rank('out'),incoming:rank('in'),damageTaken:metric('DamageTaken'),teamfightDamageTaken:metric('TeamfightDamageTaken'),heroDamage:hero,siegeDamage:siege,categories,base};
 }
 const api={valid,findAccount,summarize,recent,heroes,tactical};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NexusPlayerProfile=api;
})(typeof globalThis!=='undefined'?globalThis:this);

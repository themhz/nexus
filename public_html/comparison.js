(function(root){'use strict';
const fields={HeroDamage:'Hero damage / min',SiegeDamage:'Siege damage / min',MinionDamage:'Minion damage / min',ExperienceContribution:'XP / min',Healing:'Healing / min',Takedowns:'Takedowns / min',Deaths:'Deaths / min'};
const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
function rate(m,k){return valid(m?.score?.[k])&&valid(m?.seconds)&&m.seconds>0?60*m.score[k]/m.seconds:null}
function rows(account,hero='All',map='All'){const list=(account?.matches||[]).filter(m=>(hero==='All'||m.hero===hero)&&(map==='All'||m.map===map));const chronological=list.length>0&&list.every(m=>typeof m.played_at==='string'&&Number.isFinite(Date.parse(m.played_at)));return {chronological,matches:chronological?list.sort((a,b)=>Date.parse(a.played_at)-Date.parse(b.played_at)||a.replay_id.localeCompare(b.replay_id)):list.reverse()}}
function stats(matches,k){let wins=0,losses=0,total=0,seconds=0,samples=0;for(const m of matches){if(m.result===1)wins++;if(m.result===2)losses++;if(rate(m,k)!==null){samples++;total+=m.score[k];seconds+=m.seconds}}return {games:matches.length,wins,losses,winRate:wins+losses?100*wins/(wins+losses):null,average:seconds?60*total/seconds:null,samples}}
function compare(a,b,k){const x=rate(a,k),y=rate(b,k);return {a:x,b:y,delta:x===null||y===null?null:y-x,percent:x===null||y===null||x===0?null:100*(y-x)/x}}
const api={fields,rate,rows,stats,compare};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NexusComparison=api;
})(typeof globalThis!=='undefined'?globalThis:this);

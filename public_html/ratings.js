/* Match-relative, experimental rating. No external dependencies. */
(function(root){'use strict';
const roster={
 'Tank':"Anub'arak|Arthas|Blaze|Cho|Diablo|E.T.C.|Garrosh|Johanna|Mal'Ganis|Mei|Muradin|Stitches|Tyrael",
 'Bruiser':"Artanis|Chen|Deathwing|Dehaka|D.Va|Gazlowe|Hogger|Imperius|Leoric|Malthael|Ragnaros|Rexxar|Sonya|Thrall|Varian|Xul|Yrel",
 'Healer':"Alexstrasza|Ana|Anduin|Auriel|Brightwing|Deckard|Kharazim|Li Li|Lt. Morales|Lúcio|Malfurion|Rehgar|Stukov|Tyrande|Uther|Whitemane",
 'Support':"Abathur|The Lost Vikings|Medivh|Zarya",
 'Melee Assassin':"Alarak|The Butcher|Illidan|Kerrigan|Maiev|Murky|Qhira|Samuro|Valeera|Zeratul",
 'Ranged Assassin':"Azmodan|Cassia|Chromie|Falstad|Fenix|Gall|Genji|Greymane|Gul'dan|Hanzo|Jaina|Junkrat|Kael'thas|Kel'Thuzad|Li-Ming|Lunara|Mephisto|Nazeebo|Nova|Orphea|Probius|Raynor|Sgt. Hammer|Sylvanas|Tassadar|Tracer|Tychus|Valla|Xal'atath|Zagara|Zul'jin"};
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const lookup=Object.fromEntries(Object.entries(roster).flatMap(([r,names])=>names.split('|').map(n=>[normalize(n),r])));lookup.butcher='Melee Assassin';lookup.lostvikings='Support';
const keys=['hero','fight','participation','survival','xp','structure','camps','objective','control','healing','protection','frontline'];
const weights={
 'Ranged Assassin':[24,17,15,15,10,7,5,7,0,0,0,0],
 'Melee Assassin':[20,17,18,17,10,5,5,8,0,0,0,0],
 'Tank':[5,5,20,20,5,0,3,7,20,0,5,10],
 'Bruiser':[15,12,12,17,15,8,5,8,5,0,0,3],
 'Healer':[0,0,15,20,5,0,0,5,10,35,10,0],
 'Support':[8,5,15,15,15,5,5,7,5,5,15,0],
 'General':[15,10,15,20,15,8,7,10,0,0,0,0]};
const roles=Object.keys(weights);
const defs={hero:['Hero damage','HeroDamage'],fight:['Teamfight hero damage','TeamfightHeroDamage'],participation:['Credited takedown participation',null],survival:['Time alive',null],xp:['XP contribution','ExperienceContribution'],structure:['Structure damage','StructureDamage'],camps:['Merc camp captures','MercCampCaptures'],objective:['Map objective contribution',null],control:['Crowd control time','TimeCCdEnemyHeroes'],healing:['Healing','Healing'],protection:['Protection given to allies','ProtectionGivenToAllies'],frontline:['Teamfight damage taken (proxy)','TeamfightDamageTaken']};
// Only explicit scoreboard contribution metrics, never team wins or inferred attribution.
const mapFields={'infernalshrines':['DamageDoneToShrineMinions'],'battlefieldofeternity':['DamageDoneToImmortal'],'tombofthespiderqueen':['GemsTurnedIn'],'blackheartsbay':['CoinsPaid'],'gardenofterror':['GardenSeedsCollectedByPlayer'],'skytemple':['TimeInTemple'],'alteracpass':['CageUnlocksInterrupted'],'volskayafoundry':['TimeOnPoint'],'braxisholdout':['DamageDoneToZerg'],'warheadjunction':['NukeDamageDone']};
const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const clamp=v=>Math.max(0,Math.min(1,v));
function roleOf(p){const key=normalize(p.hero);return Object.prototype.hasOwnProperty.call(lookup,key)?lookup[key]:'General'}
function build(data,overrides={}){
 const players=data.players||[], byId=new Map(players.map(p=>[p.id,p])), duration=data.game_seconds;
 const deaths=Array.isArray(data.deaths)?data.deaths:null;
 const credited=new Map(), opportunities=new Map();
 for(const d of deaths||[]){const victim=byId.get(d.victim);if(!victim||!valid(d.seconds))continue;const unique=[...new Set(d.participants||[])].filter(id=>byId.has(id)&&byId.get(id).team!==victim.team);const teams=new Set(unique.map(id=>byId.get(id).team));for(const t of teams)opportunities.set(t,(opportunities.get(t)||0)+1);for(const id of unique)credited.set(id,(credited.get(id)||0)+1)}
 const objectiveFields=(Object.prototype.hasOwnProperty.call(mapFields,normalize(data.map))?mapFields[normalize(data.map)]:[]).filter(k=>players.some(p=>valid(p.score?.[k])));
 const objectiveField=objectiveFields[0]||null;
 const raw=(p,k)=>{const s=p.score||{};if(k==='participation'){const den=opportunities.get(p.team);return deaths&&den?(credited.get(p.id)||0)/den:null}if(k==='survival')return valid(duration)&&duration>0&&valid(s.TimeSpentDead)&&s.TimeSpentDead<=duration?1-s.TimeSpentDead/duration:null;const field=k==='objective'?objectiveField:defs[k][1];return field&&valid(s[field])?s[field]:null};
 const maxima=Object.fromEntries(keys.map(k=>[k,Math.max(0,...players.map(p=>raw(p,k)??0))]));
 const rows=players.map(p=>{const autoRole=roleOf(p),role=roles.includes(overrides[p.id])?overrides[p.id]:autoRole;let total=0,coverage=0;const metrics=keys.flatMap((k,i)=>{const weight=weights[role][i];if(!weight)return [];const value=raw(p,k),absolute=k==='survival'||k==='participation',reference=absolute?1:maxima[k];const available=value!==null&&reference>0;const fraction=available?clamp(value/reference):null;if(available){coverage+=weight;total+=weight*fraction}return [{key:k,label:defs[k][0],field:k==='objective'?objectiveField:defs[k][1],weight,value,reference:reference||null,fraction,points:available?weight*fraction:null}]});return {id:p.id,autoRole,role,coverage,rating:coverage>=60?100*total/coverage:null,metrics,credited:credited.get(p.id)||0,opportunities:opportunities.get(p.team)||0}});
 return {rows,objectiveField,roles,weights};
}
const api={build,roleOf,roles,weights};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NexusRatings=api;
})(typeof globalThis!=='undefined'?globalThis:this);

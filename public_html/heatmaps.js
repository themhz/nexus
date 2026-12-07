(function(root){'use strict';
function summarize(samples,{player='All',team='All',teams={},start=0,end=Infinity,width,height,cell=12}={}){
 const points=[],bins=new Map(),counts={};
 if(!(width>0&&height>0&&cell>0))return {points,bins:[],counts,max:0};
 for(const p of samples||[]){if(![p.x,p.y,p.seconds].every(Number.isFinite)||p.x<0||p.x>width||p.y<0||p.y>height||p.seconds<start||p.seconds>end||(player!=='All'&&p.player!==Number(player))||(team!=='All'&&teams[p.player]!==Number(team)))continue;
  points.push(p);counts[p.player]=(counts[p.player]||0)+1;
  const col=Math.min(Math.ceil(width/cell)-1,Math.floor(p.x/cell)),row=Math.min(Math.ceil(height/cell)-1,Math.floor(p.y/cell)),key=col+','+row;
  if(!bins.has(key))bins.set(key,{x:col*cell,y:row*cell,w:Math.min(cell,width-col*cell),h:Math.min(cell,height-row*cell),count:0});bins.get(key).count++;
 }
 return {points,bins:[...bins.values()],counts,max:Math.max(0,...[...bins.values()].map(b=>b.count))};
}
const api={summarize};if(typeof module!=='undefined')module.exports=api;else root.NexusHeatmaps=api;
})(typeof globalThis!=='undefined'?globalThis:this);

const assert=require('node:assert/strict'),{summarize}=require('../../../public_html/heatmaps');
const points=[{player:1,x:0,y:0,seconds:0},{player:1,x:6,y:5,seconds:5},{player:2,x:24,y:24,seconds:10},{player:2,x:25,y:10,seconds:1}];
let r=summarize(points,{width:24,height:24,cell:12});assert.equal(r.points.length,3);assert.equal(r.bins.length,2);assert.equal(r.max,2);assert.equal(r.bins[1].x,12);assert.equal(r.bins[1].y,12);
r=summarize(points,{width:24,height:24,player:'1',start:1,end:8});assert.equal(r.points.length,1);assert.equal(r.counts[1],1);
r=summarize(points,{width:24,height:24,team:'2',teams:{1:1,2:2}});assert.equal(r.points.length,1);assert.equal(r.counts[2],1);
assert.equal(summarize(points,{width:24,height:24,start:100}).max,0);console.log('Heatmap filtering, binning, edge coordinates and empty selection OK');

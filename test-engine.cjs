'use strict';
const assert=require('node:assert/strict');
global.RPD=require('./engine.js');
const L=require('./lessons.js'),Drawing=require('./diagram.js');
const {fresh,design,arch,order,rank,terminal,majorOptions,rows}=RPD;
const check=(m,k,mod=0,settings={})=>{
  const d={...fresh(m[0]>=30?'lower':'upper',m),...settings},p=design(d);
  assert.deepEqual([p.k,p.mod],[k,mod],JSON.stringify(d));return p;
};
check([],0);
check([17,27],1);
check([16,17,26,27,11,21,13],1,2);
check([34,35,36,37],2);
check([17,15,25,26],2,2);
check([12,11,21,22,26],3,1);
check([12,11,21,22,26,27],2,1);
check([11,21],4);
check([12,11,22],3,1);
check([36,46,47],3,1,{third:[48]});
check([36,46,47],2,1);
check([16,17,27],2,0,{omit:[27]});
check([17],0,0,{omit:[17]});
check([16,17],2,0,{omit:[17]});
check([16,17],3,0,{third:[18]});
assert.deepEqual(check([36,37,46,47],1).axis,[45,35]);
assert.equal(check([36,37],2,0,{blockI:true}).parts[35].clasp,'RPA');
assert.equal(check([36,37],2,0,{shallow:true}).connector,'plate');
assert.ok(!check([36,37],2,0,{avoid:[35]}).parts[35]);
assert.equal(check([16],3,0,{avoid:[17]}).k,3);
assert.deepEqual(check([16,26,27],2,1).axis,[17,25]);
assert.equal(check([25,27],2,1).parts[26].guide,'D');
assert.equal(check([25,27],2,1).parts[26].rest,'M');
assert.equal(check([25,27],2,1).warnings.some(w=>w.includes('孤立基牙')),true);
let patterns=0;
for(const j of ['upper','lower']){
  const teeth=arch(j).filter(n=>rank(n)<8);
  for(let bits=0;bits<2**teeth.length;bits++){
    const m=teeth.filter((n,i)=>bits>>i&1);
    const d=fresh(j,m),p=design(d);
    const mask=teeth.map(n=>m.includes(n)?'1':'0').join('');
    const nGaps=(mask.match(/1+/g)||[]).length;
    const endCount=Number(mask[0])+Number(mask[13]);
    const expected=!bits||m.length===14?0:endCount===2?1:endCount===1?2:nGaps===1&&mask.slice(6,8)==='11'?4:3;
    assert.equal(p.k,expected,mask);
    assert.equal(p.mod,!p.k?0:nGaps-(p.k===1?2:1),mask);
    assert.deepEqual(order(p.spans.flatMap(s=>s.teeth)),order(m));
    assert.ok(p.axis.length===0||p.axis.length===2&&p.axis.every(n=>p.main.includes(n)));
    if(!p.k||p.complex)assert.deepEqual(p.parts,{});
    else assert.ok(majorOptions(j).includes(p.connector));
    for(const [id,b] of Object.entries(p.parts)){
      const n=Number(id);
      assert(p.present.includes(n));
      if(b.clasp)assert(b.rest&&!b.indirect);
      if(b.indirect)assert(b.rest&&!b.clasp);
      if(['RPI','RPA'].includes(b.clasp))assert(terminal(p,n)&&b.rest==='M'&&b.guide==='D');
      if(b.clasp==='E')assert([n-1,n+1].some(t=>p.parts[t]?.clasp==='E'));
    }
    patterns++;
  }
}
assert.equal(L.cases.length,16);
const sampleToId=new Set();
let diagrams=0;
for(const c of L.cases){
  const d=L.load(c.id),p=design(d);
  assert(!sampleToId.has(c.id));sampleToId.add(c.id);
  assert.equal(p.k,c.k,c.title);
  assert.ok(c.refs.every(n=>L.sources[n-1]?.[3].startsWith('https://')));
  assert(rows(p).length>1);assert(p.connector);
  for(const connector of majorOptions(d.jaw)){
    d.connector=connector;
    for(const opt of [{prefix:'live-'},{mini:true,prefix:c.id+'-'},{layers:{artificial:true,axis:false}},{layers:Object.fromEntries(Object.keys(Drawing.defaults).map(k=>[k,false]))}]){
      const svg=Drawing.render(d,design(d),opt);
      assert(!/undefined|NaN|Infinity|\uFFFD/.test(svg));
      const ids=[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
      assert.equal(new Set(ids).size,ids.length);
      for(const [,ref] of svg.matchAll(/url\(#([^)]+)\)/g))assert(ids.includes(ref));
      if(!opt.mini)assert.equal((svg.match(/data-tooth=/g)||[]).length,p.visible.length);
      diagrams++;
    }
  }
}
console.log('OK · '+patterns+' default arch patterns · '+L.cases.length+' case keys · '+diagrams+' SVG variants');
console.log('Program invariants only. No clinical validation.');

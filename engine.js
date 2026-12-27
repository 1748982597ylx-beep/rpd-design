/* RPD teaching model. Keep tooth status, topological classification and
   illustrative choices separate. No patient data, scores or clinical inference. */
const RPD = (() => {
  const numerals = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'];
  const jaws = {upper:'上颌', lower:'下颌'};
  const connectors = {
    strap:['宽腭带','横跨硬腭，在两侧后牙间建立刚性连接。核对腭隆突、龈缘距离与跨度。'],
    ap:['前后腭带','前后两条宽带与两侧相连，保留中央腭部。核对前带位置、腭隆突和后缘范围。'],
    full:['全腭板','扩大硬腭覆盖，增加组织支持。需结合发音、清洁能力和腭部形态权衡。'],
    horse:['U 形腭板','避开部分腭中部，但开口形态的抗弯刚度有限。应复核挠曲风险和腭部形态。'],
    bar:['舌杆','尽量减少牙面覆盖。功能状态下要核对口底高度、舌系带、舌侧倒凹与龈缘间距。'],
    plate:['舌板','舌侧空间受限时可讨论。需核对两端支托、龈缘卫生、牙间隙和就位道。']
  };
  const rests = {M:'近中支托',D:'远中支托',B:'近远中支托',C:'舌隆突支托',I:'切支托'};
  const clasps = {RPI:'RPI 卡环组',RPA:'RPA 卡环组',A:'Akers 三臂卡环',W:'弯制卡环',E:'联合卡环'};
  const types = {1:'双侧游离缺失',2:'单侧游离缺失',3:'非游离缺失',4:'前牙跨中线缺失'};
  const qp = jaw => jaw === 'upper' ? [1,2] : [4,3]; // patient's R, L
  const side = id => [1,4].includes(Math.floor(id/10)) ? -1 : 1;
  const rank = id => id%10;
  const order = list => [...list].sort((a,b)=>a-b);
  const arch = jaw => qp(jaw).flatMap((q,s) => Array.from({length:8},(_,i)=>q*10+(s?i+1:8-i)));
  function fresh(jaw='upper', missing=[]) {
    return {jaw,missing:[...missing],third:[],omit:[],avoid:[],blockI:false,shallow:false,
      connector:'',custom:{},example:''};
  }
  const piece = () => ({rest:'',clasp:'',guide:'',indirect:false});
  const has = b => !!b && !!(b.rest||b.clasp||b.guide);
  const majorOptions = j => j==='upper'?['strap','ap','full','horse']:['bar','plate'];
  function classify(d) {
    const visible = arch(d.jaw).filter(n=>rank(n)!==8||d.third.includes(n));
    const ignored = visible.filter(n=>rank(n)===7 && d.omit.includes(n) && d.missing.includes(n));
    const ids = visible.filter(n=>!ignored.includes(n));
    const present = ids.filter(n=>!d.missing.includes(n));
    const missing = ids.filter(n=>d.missing.includes(n));
    const spans = [];
    for(let i=0;i<ids.length;){
      if(!missing.includes(ids[i])){i++;continue}
      const start=i;
      while(i<ids.length&&missing.includes(ids[i]))i++;
      const teeth=ids.slice(start,i), a=ids[start-1], b=ids[i];
      spans.push({teeth,a,b,free:!a||!b,cross:side(teeth[0])!==side(teeth.at(-1))});
    }
    const free=spans.filter(s=>s.free);
    let k=0,mod=0,reason='';
    if(!missing.length) reason=ignored.length?'所选缺牙均已设置为不修复，没有计入分型的缺隙。':'点选牙齿或牙号，标记计划修复的缺牙。';
    else if(!present.length) reason='本颌已无余留牙，超出可摘局部义齿分型范围。';
    else {
      if(free.length===2) {
        k=1;reason='两侧后牙区末端均无远中基牙，形成双侧游离端。';
      } else if(free.length===1){
        k=2; reason=(free[0].a?'左':'右')+'侧后牙区为游离端，另一侧末端有余留牙。';
      } else if(spans.length===1&&spans[0].cross){
        k=4;reason='仅有一个连续缺隙，跨过中线并位于两侧余留牙之前。Ⅳ 类无亚类。';
      } else {
        k=3;reason='各缺隙两端均有余留牙。'+(spans.some(s=>s.cross)?'前牙虽跨中线，但另有后方缺隙，由后方缺隙决定主类。':'');
      }
      mod=spans.length-(k===1?2:1);
      if(mod) reason+='另有 '+mod+' 个独立缺隙，计为第 '+mod+' 亚类。';
    }
    const title=k?'肯氏 '+numerals[k]+' 类':missing.length?'全颌缺牙':'暂未分型';
    return {k,mod,visible,ids,missing,present,ignored,spans,free,reason,title,
      label:title+(mod?' · 第 '+mod+' 亚类':'')};
  }
  // A distal extension is identified from the span, never from a tooth number alone.
  const terminal = (c,n) => c.free.some(s=>(s.a||s.b)===n);
  function design(d) {
    const c=classify(d), {k,missing,present,spans}=c, upper=d.jaw==='upper';
    const avail=present.filter(n=>!d.avoid.includes(n));
    const choices=s=>avail.filter(n=>side(n)===s);
    const complex=k && (avail.length<4||!choices(-1).length||!choices(1).length||
      c.free.some(s=>s.cross) || missing.length>=10);
    const auto={},warnings=[];
    const isolated=avail.filter(n=>spans.filter(s=>s.a===n||s.b===n).length===2);
    let connector='',axis=[];
    const nearest=(s,r,min=3)=>choices(s).filter(n=>rank(n)>=min&&!has(auto[n]))
      .sort((a,b)=>Math.abs(rank(a)-r)-Math.abs(rank(b)-r))[0];
    function put(n,rest,clasp='',guide='',indirect=false) {
      if(!avail.includes(n))return;
      const b=auto[n] ||= piece();
      if(rank(n)<4) rest='C';
      if(b.rest && b.rest!==rest && rank(n)>=4) b.rest='B';
      else b.rest=rest;
      if(clasp && !b.clasp)b.clasp=clasp;
      if(guide) b.guide=b.guide&&b.guide!==guide?'B':guide;
      b.indirect=indirect && !b.clasp;
    }
    if(k && !complex){
      if(upper) connector=missing.length>=7?'full':k===3&&!spans.some(s=>s.cross)?'strap':'ap';
      else connector=d.shallow?'plate':'bar';
      for(const s of c.free){
        const n=s.a||s.b;
        put(n,'M',rank(n)>=4?(d.blockI?'RPA':'RPI'):rank(n)===3?'W':'','D');
      }
      for(const s of spans.filter(s=>!s.free)){
        for(const [n,other] of [[s.a,s.teeth[0]],[s.b,s.teeth.at(-1)]]){
          const edge=side(n)===side(other)&&rank(other)>rank(n)?'D':'M';
          // A tooth between two spaces needs its own survey. Never overwrite
          // the distal plate of a terminal assembly with a second plate.
          if(terminal(c,n))continue;
          put(n,edge,k!==4 && rank(n)>=4&&!isolated.includes(n)?'A':'',edge);
        }
      }
      // Keep the marginal positions for discussion instead of clasping every tooth.
      for(const s of [-1,1]){
        const contacts=choices(s).filter(n=>auto[n]?.clasp).sort((a,b)=>rank(a)-rank(b));
        for(const n of contacts.slice(1,-1))auto[n].clasp='';
      }
      // Include the opposite quadrant in a one-sided design. A paired embrasure
      // is only drawn when two truly adjacent posterior teeth are available.
      for(const s of [-1,1]){
        if(choices(s).some(n=>auto[n]?.clasp))continue;
        const n=nearest(s,6,4);
        if(!n)continue;
        const peer=[n-1,n+1].find(p=>rank(p)>=4&&choices(s).includes(p)&&!has(auto[p]));
        if(peer&&k!==4&&!choices(s).some(n=>has(auto[n]))){
          put(Math.min(n,peer),'D','E');put(Math.max(n,peer),'M','E');
        } else put(n,'M','A');
      }
      if(k===1 || k===2){
        const sides = k===1?[-1,1]:[-side(c.free[0].a||c.free[0].b)];
        for(const s of sides){
          const main = choices(s).filter(n=>auto[n]?.rest).map(rank);
          const n=nearest(s,k===1?3:4);
          if(n && main.length && rank(n)<Math.max(...main))put(n,'M','','',true);
        }
      }
      if(k===4 && missing.length>=4){
        for(const s of [-1,1]){
          const n=nearest(s,7,6);
          if(n && choices(s).some(t=>auto[t]?.clasp&&rank(t)<rank(n)))put(n,'D','','',true);
        }
      }
    }
    if(k&&d.connector)connector=d.connector;
    const parts={};
    if(k)for(const n of avail){
      const b=d.custom[n]||auto[n];
      if(has(b))parts[n]={...b};
    }
    const withRest=Object.keys(parts).map(Number).filter(n=>parts[n].rest&&!parts[n].indirect);
    const distal=s=>withRest.filter(n=>side(n)===s).sort((a,b)=>rank(b)-rank(a))[0];
    if(k===1 || k===2){
      axis=[-1,1].map(s=>{
        const t=c.free.map(g=>g.a||g.b).find(n=>side(n)===s);
        return t ? (withRest.includes(t)?t:null) : distal(s);
      });
    }
    if(k===4&&missing.length>=4)axis=[spans[0].a,spans[0].b];
    if(!axis.every(n=>n&&withRest.includes(n))||axis[0]===axis[1])axis=[];
    const ids=order(Object.keys(parts).map(Number));
    const direct=ids.filter(n=>parts[n].clasp);
    const indirect=ids.filter(n=>parts[n].indirect);
    const main=ids.filter(n=>parts[n].rest&&!parts[n].indirect);
    const guides=ids.filter(n=>parts[n].guide);
    if(k){
      if(complex)warnings.push('余留牙少或分布集中，暂停自动布置。可手工绘制，需另行评估支持与稳定。');
      if(!complex&&!connector)warnings.push('尚未选择大连接体。');
      if(!complex&&(!direct.some(n=>side(n)<0)||!direct.some(n=>side(n)>0)))warnings.push('两侧直接固位分布不完整，请复核跨弓稳定和固位条件。');
      const adjacent=[...new Set(spans.flatMap(s=>[s.a,s.b]).filter(Boolean))];
      const noRest=adjacent.filter(n=>!parts[n]?.rest||parts[n]?.indirect);
      if(!complex&&noRest.length)warnings.push(noRest.join('、')+' 邻缺隙处没有主要支托，请核查支持来源。');
      if((k===1||k===2)&&!complex&&!indirect.length)warnings.push('游离端未标独立间接固位，请核对抗翘起措施。');
      if(!complex&&adjacent.some(n=>rank(n)<3))warnings.push('切牙邻接缺隙，须评估舌面形态、牙周支持和美观。');
      if(k===4&&missing.length>=4&&!indirect.length&&!complex)warnings.push('长前牙缺隙需复核后方抗旋转措施。');
      if(upper&&connector==='horse')warnings.push('U 形腭板的抗弯刚度有限，请核对适用条件。');
      if(!upper&&d.shallow&&connector==='bar')warnings.push('舌侧空间受限与舌杆选择可能冲突。');
      for(const n of ids){
        const b=parts[n];
        if(b.clasp==='RPI'&&d.blockI)warnings.push(n+' 的 I 杆路径可能受阻。');
        if(b.clasp==='E'&&![n-1,n+1].some(p=>parts[p]?.clasp==='E'&&
          (p<n?b.rest==='M'&&parts[p].rest==='D':b.rest==='D'&&parts[p].rest==='M')))
          warnings.push(n+' 的联合卡环缺少配对支托，请改为单牙卡环或恢复自动设计。');
        if(['RPI','RPA'].includes(b.clasp)&&(b.rest!=='M'||b.guide!=='D'))warnings.push(n+' 的游离端卡环组与另一缺隙共用基牙，需重新分析支托及导平面。');
        if(b.clasp==='A'&&terminal(c,n))warnings.push(n+' 在游离端使用常规三臂卡环，需评估基牙扭矩。');
        if(isolated.includes(n))warnings.push(n+' 位于两个缺隙之间，孤立基牙的承载能力与就位道需单独核对。');
      }
    }
    if(k&&Object.keys(d.custom).length&&main.length===0&&!complex)warnings.push('未标主要支托，需重评支持方式。');
    const support=!k?'':complex||!main.length?'需个别评估':k<3?'混合支持式':missing.length>=6||spans.some(s=>s.teeth.length>=4)?'牙支持与混合支持待比较':'牙支持式为主';
    return {...c,complex:!!complex,parts,connector,axis,main,direct,indirect,guides,avail,auto,warnings,support};
  }
  const shortGuide={M:'近中',D:'远中',B:'近远中'};
  function groups(ids,parts,key,names) {
    const rows={};
    for(const id of ids) (rows[parts[id][key]]||=[]).push(id);
    return Object.entries(rows).map(([v,teeth])=>[teeth,names[v]]);
  }
  function rows(p){
    const split=(what,ids,field,labels)=>groups(ids,p.parts,field,labels).map(([t,l])=>[what,t.join('、'),l]);
    return [
      ['大连接体','',connectors[p.connector]?.[0]||'待选'],
      ...split('支托',p.main,'rest',rests),...split('直接固位',p.direct,'clasp',clasps),
      ...split('间接固位',p.indirect,'rest',rests),...split('邻面板',p.guides,'guide',shortGuide),
      ...p.spans.map(s=>['基托',order(s.teeth).join('、'),s.free?'游离端基托':'非游离端基托'])
    ];
  }
  return {numerals,jaws,connectors,rests,clasps,types,qp,side,rank,order,arch,fresh,piece,has,majorOptions,
    classify,terminal,design,shortGuide,groups,rows};
})();
if(typeof module!=='undefined')module.exports=RPD;

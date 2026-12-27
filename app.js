'use strict';
(()=>{
const {jaws,numerals,rank,side,qp,arch,order,design,rests,clasps,connectors,types,groups,majorOptions}=RPD;
const {cases,sources}=Lessons;
const $=s=>document.querySelector(s);
const app=$('#app'), dialog=$('#dialog');
const copy=x=>JSON.parse(JSON.stringify(x));
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=ids=>order(ids).join('、');
const glyph=(key,label)=>`<span class="key ${key}"></span>${label||''}`;
const btn=(act,ico,title,extra='',word='')=>`<button data-act="${act}" aria-label="${title}" title="${title}" ${extra}>${icon(ico)}${word}</button>`;
const opts=(keys,sel,dict)=>keys.map(k=>`<option value="${k}"${k===sel?' selected':''}>${dict[k]||k}</option>`).join('');
const tick=(id,txt,on,extra='')=>`<label class="tick"><input type="checkbox" id="${id}" ${on?'checked':''} ${extra}><span>${txt}</span></label>`;
const field=(id,label,keys,value,dict)=>`<label class="field"><span>${label}</span><select id="${id}">${opts(keys,value,dict)}</select></label>`;
const rowLink=(act,ic,label,desc)=>`<button class="item" data-act="${act}">${icon(ic,23)}<span><b>${label}</b><small>${desc}</small></span>${icon('next',16)}</button>`;
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
let jaw='upper', docs={upper:Lessons.load('mixed'),lower:Lessons.load('bilateral')};
const past={upper:[],lower:[]}, future={upper:[],lower:[]};
let mode='missing',panel='parts',focus=0,expanded=false,zoom=1,filter=0,jawFilter='',page='studio';
let layers={...Drawing.defaults},pop=false,noticeTimer,diagramState,activeDialog='';
const current=()=>docs[jaw];
const isManual=d=>!!(d.connector||Object.keys(d.custom).length);
const example=d=>cases.find(c=>c.id===d.example);
const layerNames={base:'基托',frame:'连接体',guide:'邻面板',rest:'主要支托',clasp:'卡环',indirect:'间接固位',axis:'支点线',numbers:'牙位编号',artificial:'模拟排牙'};
function toast(msg){
  clearTimeout(noticeTimer);
  $('#notice').textContent=msg;$('#notice').classList.add('on');
  noticeTimer=setTimeout(()=>$('#notice').classList.remove('on'),3100);
}
function commit(next){
  if(JSON.stringify(next)===JSON.stringify(current()))return false;
  past[jaw].push(current());if(past[jaw].length>60)past[jaw].shift();
  future[jaw]=[];docs[jaw]=next;return true;
}
function goHistory(back){
  const from=(back?past:future)[jaw],to=(back?future:past)[jaw];
  if(!from.length)return;
  to.push(current());docs[jaw]=from.pop();focus=0;render();
}
function resetView(){
  mode='missing';focus=0;layers={...Drawing.defaults};zoom=1;pop=false;
}
function openCase(id,why=true){
  if(!cases.some(c=>c.id===id))return;
  const next=Lessons.load(id);jaw=next.jaw;commit(next);resetView();
  panel=why?'why':'parts';expanded=false;
}
function mini(d,p){
  const up=d.jaw==='upper';
  return `<svg class="mini" viewBox="0 0 104 88" aria-hidden="true"><g transform="${up?'':'translate(0 88) scale(1 -1)'}">${p.visible.map(n=>{
    const {x,y,a,s,w,h}=Drawing.loc(d.jaw,n);
    return `<rect x="${-w*.077}" y="${-h*.075}" width="${w*.154}" height="${h*.15}" rx="3.5" transform="translate(${52+(x-350)*.187} ${3+y*.164}) rotate(${a*s})" fill="${p.missing.includes(n)?'#f58b81':p.ignored.includes(n)?'transparent':'white'}" stroke="${p.missing.includes(n)?'#d96c68':'#96a4d3'}" stroke-width="1.35"/>`;
  }).join('')}</g></svg>`;
}
function chart(d,p){
  return `<div class="art" id="art">
      <div class="viewport"><div class="model" style="width:${zoom*100}%;height:${zoom*100}%">${Drawing.render(d,p,{layers,selected:focus,prefix:'live-'})}</div></div>
      <span class="orientation r">R<span>患者右</span></span><span class="orientation l">L<span>患者左</span></span>
      <div class="corner">
        ${btn('layers','layers','显示图层','aria-expanded="'+pop+'" class="'+(pop?'selected':'')+'"')}
        ${btn('expand',expanded?'shrink':'zoom',expanded?'退出大图':'放大画布')}
      </div>
      <div class="zoomer">${btn('out','minus','缩小',zoom===1?'disabled':'')}<button data-act="fit" title="恢复原始比例">${Math.round(zoom*100)}%</button>${btn('in','plus','放大',zoom>=2.5?'disabled':'')}</div>
      <button data-act="artificial" class="try ${layers.artificial?'selected':''}" aria-pressed="${layers.artificial}">${icon('tooth',17)}${layers.artificial?'查看支架':'模拟排牙'}</button>
      ${pop?`<div class="layerbox"><div><b>图层显示</b><button data-act="showall">恢复默认</button></div>
        <button class="border wide" data-act="archonly">仅看缺牙</button>
        ${Object.entries(layerNames).map(([k,v])=>tick('lay-'+k,v,layers[k],'data-layer="'+k+'"')).join('')}</div>`:''}
    </div>`;
}
function canvas(d,p){
  return `<section class="board card" aria-label="交互牙弓">
    <div class="tools">
      <div class="switch" role="group" aria-label="当前牙弓">${Object.keys(jaws).map(j=>btn('jaw-'+j,j,jaws[j],'aria-pressed="'+(jaw===j)+'"',jaws[j])).join('')}</div>
      <div class="modes" role="group" aria-label="操作模式">
        ${btn('missing','cursor','选择缺牙','aria-pressed="'+(mode==='missing')+'"','选择缺牙')}
        ${btn('edit','edit','编辑部件','aria-pressed="'+(mode==='edit')+'"','编辑部件')}
      </div>
      <div class="history">
        ${btn('undo','undo','撤销',!past[jaw].length?'disabled':'')}
        ${btn('redo','redo','重做',!future[jaw].length?'disabled':'')}
        ${btn('clear','clear','清空本颌','class="erase"','<span>清空</span>')}
      </div>
    </div>
    ${chart(d,p)}
    <div class="legend">${['base','frame','clasp','rest','indirect','axis'].map(k=>`<button title="切换${layerNames[k]}" data-act="toggle-${k}" aria-pressed="${layers[k]}">${glyph(k,layerNames[k])}</button>`).join('')}</div>
    <div class="picked"><b>缺失牙位</b><div class="chips">
      ${order(d.missing).map(n=>`<button data-act="tooth-${n}" title="恢复 ${n}" class="${p.ignored.includes(n)?'skip':''}">${n}${p.ignored.includes(n)?' 不修复':''}${icon('x',14)}</button>`).join('')||'<small>点击牙齿或牙号选择</small>'}
      </div><button data-act="settings" class="pref">${icon('tune',17)}分型设置</button>
    </div>
  </section>`;
}
function summary(d,p){
  return `<div class="summary">
    <div><button class="summaryhint" data-act="rule">Kennedy 分型 ${icon('help',15)}</button>
    <h1>${p.title}${p.mod?`<span>第 ${p.mod} 亚类</span>`:''}</h1>
    <p>${p.k?types[p.k]+'<em>·</em>'+p.spans.length+' 个缺隙<em>·</em>'+p.missing.length+' 颗拟修复':p.reason}</p></div>
    ${mini(d,p)}</div>`;
}
function tabs(){
  return `<div class="tabs"><button data-act="parts" aria-pressed="${panel==='parts'}">支架设计</button><button data-act="why" aria-pressed="${panel==='why'}">设计讲解</button></div>`;
}
function cardPart(title,k,ids,prop,labels,p){
  if(!ids.length)return '';
  return `<div class="group"><h3>${glyph(k,title)}</h3>${groups(ids,p.parts,prop,labels).map(([teeth,t])=>`<button data-act="part-${teeth.join(',')}" class="partrow">
    <span>${t}</span><span class="nums">${teeth.map(n=>`<b>${n}</b>`).join('')}</span>${icon('next',16)}</button>`).join('')}</div>`;
}
function refs(ids){return ids.map(i=>`<a href="${sources[i-1][3]}" target="_blank" rel="noopener" title="${sources[i-1][1]}">[${i}]</a>`).join(' ')}
function warnings(p){
  return p.warnings.length?`<div class="warning">${p.warnings.map(w=>`<p>${icon('warn',16)}<span>${w}</span></p>`).join('')}</div>`:'';
}
function parts(d,p){
  const select=field('major','大连接体',majorOptions(jaw),p.connector,Object.fromEntries(Object.entries(connectors).map(([k,a])=>[k,a[0]])));
  return `<div class="details">
    <div class="method"><div><small>支持方式</small><strong>${p.support}</strong></div>
    ${p.connector?select:field('major','大连接体',['',...majorOptions(jaw)],'',{'':'待选择',...Object.fromEntries(Object.entries(connectors).map(([k,a])=>[k,a[0]]))})}</div>
    <div class="partlist">
    ${cardPart('直接固位体','clasp',p.direct,'clasp',clasps,p)}
    ${cardPart('主要支托','rest',p.main,'rest',rests,p)}
    ${cardPart('间接固位','indirect',p.indirect,'rest',rests,p)}
    ${cardPart('邻面板','guide',p.guides,'guide',RPD.shortGuide,p)}
    </div>
    ${!p.main.length&&!p.direct.length?'<button class="border wide" data-act="edit">点选余留牙添加部件</button>':''}
    ${warnings(p)}
    <div class="recalc"><button data-act="settings">${icon('tune',16)}设计条件</button><button data-act="reset">${icon('reset',16)}重新生成</button></div>
    </div>`;
}
function why(d,p){
  const c=example(d),original=c&&!isManual(d)&&JSON.stringify(d)===JSON.stringify(Lessons.load(c.id));
  const title=original?'案例讲解':c?'原案例对照':'设计思路';
  const detail=[];
  const sourceCase=c&&Lessons.readings[c.id];
  if(p.k){
    detail.push(['如何分型',p.reason+(p.ignored.length?' '+names(p.ignored)+' 不参与分型。':'')]);
    if(p.complex)detail.push(['先核实支持条件','仅从牙位无法推定基牙承载能力。请结合牙周、剩余牙槽嵴与咬合条件讨论，草图允许手工标记。']);
    else detail.push(['支持与稳定',p.k<=2?'游离端需要考虑基牙与牙槽嵴黏膜的位移差异。基托功能性伸展、末端支托位置和卡环释放方式需一起判断。':p.k===3?'两端余留牙可提供支持。先评估缺隙邻牙，再按跨度与牙周情况评估是否需要黏膜参与承载。':'前牙修复同时考虑唇部支撑、发音、覆合覆盖与金属暴露。缺隙较长时还需评估组织支持和前方基托旋转。']);
    if(p.axis.length)detail.push(['支点线与间接固位',p.axis.join(' 与 ')+' 的支托连成假设旋转轴。'+(p.indirect.length?'图中 '+names(p.indirect)+' 为辅助支托。观察它们与轴线的垂直距离，并核对支持条件和连接刚度。':'请评估是否需要在轴线另一侧布置辅助支托。')+'虚线不代表实测运动轨迹。']);
    if(p.connector)detail.push([connectors[p.connector][0],connectors[p.connector][1]]);
    for(const t of ['RPI','RPA','A','E','W']){
      const teeth=p.direct.filter(n=>p.parts[n].clasp===t);
      if(teeth.length)detail.push([names(teeth)+' · '+clasps[t],{
        RPI:'近中支托、远中邻面板与颊侧 I 杆共同作用。先确认前庭深度、系带、软组织倒凹及合适的牙面倒凹。',
        RPA:'近中支托和远中邻面板保留，固位臂改从牙冠侧接近。需要特殊臂形并核查观测线，不能直接套用常规三臂卡环。',
        A:'从牙冠侧接近倒凹。先核对支持、固位和对抗作用，再结合就位道与美观选择臂端位置。',
        E:'相邻两牙的邻间隙参与连接。需核对两侧支托窝、共同就位道、咬合及金属所需空间。',
        W:'这里只画出弯制卡环的路径示意。实际弹性、倒凹量和对抗作用仍需结合基牙外形核查。'
      }[t]]);
    }
    if(p.guides.length)detail.push(['邻面板与就位道',names(p.guides)+' 邻面板位置随缺隙与编辑调整。应在观测仪上分析共同就位道、导平面、干扰及倒凹。']);
    detail.push(['基托覆盖',p.spans.map(s=>names(s.teeth)+(s.free?' 为游离端，复核功能边缘及组织支持':' 两端有余留牙，复核清洁空间与负载分配')).join('。')+'。网格仅标记区域。']);
  }
  return `<div class="details lessons">
    ${c?`<div class="exercise"><small>${title} · ${c.title}</small><h3>${c.question}</h3><p>${c.lesson}</p><p class="trytext">试一试　${c.task}</p>
      <div>图谱第 ${c.pages} 页　${refs(c.refs)}</div>${!original?`<button data-act="restore-${c.id}">恢复案例原图 ${icon('reset',14)}</button>`:''}</div>`:''}
    ${detail.map(([t,v])=>`<section><h3>${t}</h3><p>${v}</p></section>`).join('')}
    ${sourceCase?`<section class="compare"><h3>与图谱和文献对照</h3><p>${sourceCase[0]} ${refs(sourceCase[1])}</p></section>`:''}
    ${warnings(p)}
    <small>参考图谱第 3、4、6 章及 ${refs([1,2,3,4,5,6,7])}</small>
    </div>`;
}
function inspector(d,p){
  return `<aside class="card inspector">${summary(d,p)}${p.k?tabs()+(panel==='parts'?parts(d,p):why(d,p)):
    `<div class="empty">${icon('upper',40)}<h2>${p.missing.length?'无余留牙支持':'从牙弓开始'}</h2><p>${p.reason}</p><a class="border" href="#cases">从案例载入 ${icon('arrow',16)}</a></div>`}</aside>`;
}
function brief(d,p){
  return `<div class="brief">
    <div>${icon('info',16)}${mode==='missing'?'点击牙齿或牙号切换缺失状态，支架随牙位更新。':'点选余留牙，修改支托、卡环及邻面板。'}${isManual(d)?'<strong> 更改缺牙将重新生成部件。</strong>':''}</div>
    <button data-act="save">${icon('save',17)}保存方案</button></div>`;
}
function overview(d,p){
  const c=example(d);
  return `<div class="topline"><div><h2>可摘局部义齿设计</h2><span class="edu">教学版</span></div>
    <div class="loaded">${c?`<button data-act="why">${icon('book',17)}${isManual(d)?'基于示例':'当前示例'} · ${c.title} ${icon('next',15)}</button>`:'<span>自定义练习</span>'}
    <a class="open-cases" href="#cases">${icon('grid',16)}切换案例</a></div></div>`;
}
function gallery(){
  const filtered=cases.filter(c=>(!filter||c.k===filter)&&(!jawFilter||jawFilter===c.jaw));
  return `<div class="page-title"><div><h1>案例图谱</h1><p>16 个教学练习。载入后可查看设计讲解、改动牙位和部件。</p></div>
    <a href="#studio" class="border">${icon('back',16)}返回工作台</a></div>
    <div class="filters"><div>${['全部','Ⅰ 类','Ⅱ 类','Ⅲ 类','Ⅳ 类'].map((t,i)=>`<button data-act="filter-${i}" aria-pressed="${filter===i}">${t}</button>`).join('')}</div>
      <select aria-label="筛选牙弓" id="jawFilter">${opts(['','upper','lower'],jawFilter,{'':'全部牙弓',...jaws})}</select></div>
    <div class="gallery">${filtered.map(c=>{
      const d=Lessons.load(c.id),p=design(d);
      return `<a class="sample card" href="#case/${c.id}"><div class="thumb">${Drawing.render(d,p,{mini:true,prefix:c.id+'-'})}</div>
         <div class="sampletext"><small>${p.label}　·　${jaws[d.jaw]}</small>
         <h2>${c.title} ${icon('arrow',17)}</h2><p>${c.question}</p><span>缺牙　${names(c.missing)}</span></div></a>`;
    }).join('')}</div>`;
}
function bibliography(){
  return `<div class="page-title"><div><h1>设计依据</h1><p>从缺隙分布到支架草图，分清可计算的结果与需要检查的条件。</p></div><a href="#studio" class="border">${icon('back',16)}返回工作台</a></div>
    <article class="card source">
      <h2>图谱与练习</h2>
      <p>郑元俐主编《可摘局部义齿设计图谱》，上海世界图书出版公司，2012 年，第 1 版，ISBN 978-7-5100-4392-5。页码采用书内印刷页。</p>
      <div class="chapters">${[['第 1、2 章','1–26 页','支点线、运动方向、咬合与美观'],['第 3 章','27–37 页','支持、固位、稳定和导平面'],['第 4 章','38–55 页','连接体、支托、RPI / RPA 和模型分析'],['第 6 章','70–145 页','Ⅰ 类 70 页起 · Ⅱ 类 94 页起 · Ⅲ 类 120 页起 · Ⅳ 类 142 页起']].map(([t,n,v])=>`<div><b>${t}</b><small>${n}</small><span>${v}</span></div>`).join('')}</div>
      <p>案例是根据上述章节及下方教学资料编写的假设情境，牙位组合和部件已简化。页码用于回查原理。本站未收录扫描页、患者照片或逐例复制的设计图。</p>
      <h2>分型怎样得到</h2>
      <p>用 FDI 两位数记录恒牙，以计划拔牙完成后的牙列为准。默认计入拟修复的第二磨牙。未纳入的第三磨牙不参与分型，选择作基牙后才加入。设置为不修复的缺失第二磨牙排除在外。仅排除某牙承担部件时，该牙仍属余留牙。${refs([2,3])}</p>
      <p>同一牙弓中连续缺失算一个缺隙。双侧游离为Ⅰ类，单侧游离为Ⅱ类。没有游离端时，只有一个跨中线且位于余留牙前方的连续缺隙为Ⅳ类，其余有界缺隙为Ⅲ类。除决定主类的缺隙外，每多一处独立缺隙增加一个亚类计数。Ⅳ类无亚类。无待修复缺隙或无余留牙时不强行分型。</p>
      <h2>怎么读自动草图</h2>
      <p>① 先标基托区及邻缺隙牙。游离端末端后牙以近中支托配合远中邻面板为例。I 杆通路受限时展示 RPA 作为比较。两端有牙的间隙优先示意邻缺隙支托。前牙邻接处慎用可见卡环。${refs([4,7,9])}</p>
      <p>② 对侧后牙参与跨弓固位。虚线连接选定支托，作为简化的旋转轴，供讨论间接固位的位置。支点线可能随受力和部件改变，二维图不能计算翘动量、固位力或真实倒凹。${refs([2,5])}</p>
      <p>③ 上颌以宽腭带、前后腭带和全腭板示范不同覆盖范围。下颌对照舌杆与舌板。覆盖与刚度要同时结合组织支持、清洁、功能性口底和解剖限制考虑。${refs([6,8])}</p>
      <p>系统用牙位、缺隙长短和少量可选条件生成一种练习起点。自动布置的牙数阈值仅为程序规则，无临床分界意义。遇到集中余留、极少候选基牙或跨中线游离缺隙时保留分型与手工绘制。浅色网格为拟修复区，导平面、卡环和义齿边界均为示意。图层开关只改变显示。</p>
      <div class="scope"><b>使用范围</b><p>未经过独立临床审校。真实设计须由口腔修复医师结合病史、口内及影像检查、牙体牙周、黏膜、咬合、模型观测和患者意愿确认。没有加工尺寸、牙体预备量或就位道测量功能。${refs([1])}</p>
      <p>方案只在本机处理。请勿输入患者姓名或病历资料。导出文件或分享截图前自行检查内容。</p></div>
      <h2>公开资料与病例</h2>
      <ol>${sources.map(([author,t,n,u],i)=>`<li><a href="${u}" target="_blank" rel="noopener">[${i+1}] ${t} ${icon('external',14)}</a><p>${author} · ${n}</p></li>`).join('')}</ol>
      <p>功能调研还参考了 <a href="https://www.ezrpd.com/pages/main/" target="_blank" rel="noopener">EZRPD</a> 公开展示的点选、连接体和案例交互，仅用于了解操作方式。</p>
    </article>`;
}
function render(){
  const d=current(),p=design(d);
  const old=$('.viewport'),offset=old&&zoom>1?[old.scrollLeft,old.scrollTop]:null;
  document.body.classList.toggle('expanded',expanded);
  document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(page==='cases')app.innerHTML=gallery();
  else if(page==='sources')app.innerHTML=bibliography();
  else {
    app.innerHTML=overview(d,p)+'<div class="layout"><div class="col">'+canvas(d,p)+brief(d,p)+'</div>'+inspector(d,p)+'</div>';
    const view=$('.viewport');
    if(offset){view.scrollLeft=offset[0];view.scrollTop=offset[1]}
    if(diagramState){
      view.scrollLeft=diagramState[0]*view.scrollWidth-view.clientWidth/2;
      view.scrollTop=diagramState[1]*view.scrollHeight-view.clientHeight/2;diagramState=null;
    }
  }
}
function route(){
  const hash=location.hash.slice(1);
  if(dialog.open)dialog.close();
  if(hash.startsWith('case/'))openCase(hash.slice(5));
  page=['cases','sources'].includes(hash)?hash:'studio';pop=false;expanded=false;
  if(hash.startsWith('case/'))history.replaceState(null,'','#studio');
  render();window.scrollTo(0,0);
}
function modal(title,body,footer='',kind=''){
  activeDialog=kind;
  dialog.innerHTML=`<div class="dh"><h2 id="dtitle">${title}</h2>${btn('close','x','关闭')}</div><div class="db">${body}</div>${footer?'<div class="df">'+footer+'</div>':''}`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function ok(action,word='应用'){
  return `<button class="border" data-act="close">取消</button><button class="primary" data-act="${action}">${word}</button>`;
}
function settings(){
  const d=current(),sevens=d.missing.filter(n=>rank(n)===7);
  modal('分型与设计条件',`<h3>参与分型的牙位</h3>
    <p>按计划拔牙后的牙列选择。缺失的第二磨牙可单独设为不修复，仅纳入参与支持的第三磨牙。</p>
    ${sevens.length?`<div class="inline">${order(sevens).map(n=>tick('use'+n,'修复 '+n,!d.omit.includes(n))).join('')}</div>`:''}
    <div class="inline">${qp(jaw).map(q=>tick('use'+q+'8',q+'8 作基牙',d.third.includes(q*10+8))).join('')}</div>
    <hr><h3>支架设计假设</h3>
    ${tick('blockI','I 杆通路受限，游离端后牙比较 RPA',d.blockI)}
    ${jaw==='lower'?tick('shallow','功能性舌侧空间不足，比较舌板',d.shallow):''}
    <p>未勾选时按常规教学条件示意。点击「编辑部件」可将余留牙排除出候选基牙。更改条件会重新生成本颌部件，可撤销。</p>`,ok('applySettings','应用并生成'));
}
function applySettings(){
  const d=copy(current());
  d.third=qp(jaw).map(q=>q*10+8).filter(n=>$('#use'+n).checked);
  d.omit=d.missing.filter(n=>rank(n)===7&&!$('#use'+n).checked);
  d.blockI=$('#blockI').checked;
  d.shallow=!!$('#shallow')?.checked;
  if(JSON.stringify(d)!==JSON.stringify(current())){
    d.avoid=d.avoid.filter(n=>rank(n)!==8||d.third.includes(n));
    d.custom={};d.connector='';
    if(JSON.stringify(d.third)!==JSON.stringify(current().third)||JSON.stringify(d.omit)!==JSON.stringify(current().omit))d.example='';
    commit(d);focus=0;
  }
  dialog.close();render();
}
function partEditor(n){
  const d=current(),p=design(d),b=p.parts[n]||RPD.piece();
  if(!p.k||!p.present.includes(n)){toast('先选择缺牙，再点余留牙编辑部件。');return}
  const r=rank(n),excluded=d.avoid.includes(n);
  focus=n;render();
  const restKeys=r<4?['','C','I']:['','M','D','B'];
  const claspKeys=['',...(r>=4?['A']:[]),'W',...(RPD.terminal(p,n)&&r>=4?['RPI','RPA']:[]),...(b.clasp==='E'?['E']:[])];
  const near=p.spans.some(g=>g.a===n||g.b===n);
  modal('编辑部件 · '+n,`<div class="editloc"><b>${jaws[jaw]}${side(n)<0?'右':'左'}侧${['','中切牙','侧切牙','尖牙','第一前磨牙','第二前磨牙','第一磨牙','第二磨牙','第三磨牙'][r]}</b>
    <span>${RPD.terminal(p,n)?'末端基牙':near?'邻近缺隙':'余留牙'}</span></div>
    ${r!==8?tick('exclude','不作基牙，保留该牙参与分型',excluded):'<p>第三磨牙是否参与支持，可在分型设置中修改。</p>'}
    <div id="editable">
    ${field('rest','支托位置',restKeys,b.rest,{'':'无支托',...rests})}
    ${field('editor-clasp','直接固位',claspKeys,b.clasp,{'':'无卡环',...clasps})}
    ${field('guide','邻面板',['','M','D','B'],b.guide,{'':'无邻面板',...RPD.shortGuide})}
    ${tick('aux','作为间接固位支托',b.indirect)}
    <small id="editnote"></small></div>
    <p>支托和卡环仅作位置示意，需另行检查牙周、倒凹、间隙及共同就位道。</p>`,
    `<button class="linkbtn" data-act="defaultPart">${icon('reset',16)}恢复自动</button>${ok('applyPart','应用修改')}`,'part');
  syncEditor();
}
function syncEditor(changed=''){
  const r=$('#rest'),c=$('#editor-clasp'),a=$('#aux'),g=$('#guide');
  const blocked=!!$('#exclude')?.checked,kit=['RPI','RPA'].includes(c.value);
  $('#editable').hidden=blocked;
  if(kit){r.value='M';g.value='D'}
  if(c.value==='E')r.value=design(current()).auto[focus]?.rest||'M';
  if(changed==='aux'&&a.checked){c.value='';if(!r.value)r.value=rank(focus)<4?'C':'M'}
  if(changed==='editor-clasp'&&c.value){a.checked=false;if(!r.value)r.value=rank(focus)<4?'C':'M'}
  if(changed==='rest'&&!r.value){a.checked=false;c.value=''}
  r.disabled=kit||c.value==='E';g.disabled=kit;a.disabled=kit||c.value==='E';
  $('#editnote').textContent=kit?'此卡环组联动近中支托和远中邻面板。'+(c.value==='RPI'?'先确认 I 杆的龈向接近通路。':'需核查特殊圆环臂与观测线的关系。'):c.value==='E'?'联合卡环由两颗相邻后牙组成。改单牙后请复核另一牙。':'卡环与独立间接固位在此练习中分开标记。';
}
function savePart(reset){
  const d=copy(current()),n=focus,blocked=!reset&&!!$('#exclude')?.checked;
  d.avoid=d.avoid.filter(t=>t!==n);
  if(blocked)d.avoid.push(n);
  if(blocked||reset)delete d.custom[n];
  else d.custom[n]={rest:$('#rest').value,clasp:$('#editor-clasp').value,guide:$('#guide').value,indirect:$('#aux').checked};
  commit(d);dialog.close();panel='parts';focus=0;render();toast(n+' 已更新');
}
function explain(){
  const p=design(current());
  modal('Kennedy 分型依据',`<h3>${p.label}</h3><p>${p.reason}</p>
    ${p.spans.map(s=>`<div class="editloc"><b>${names(s.teeth)}</b><span>${!p.k?'无余留牙':s.free?'游离端':s.cross?'跨中线有界缺隙':'有界缺隙'}</span></div>`).join('')}
    ${p.ignored.length?'<p>不修复，已忽略 '+names(p.ignored)+'</p>':''}
    <p>决定主类后，按其余独立缺隙数计算亚类。只有单一前方缺隙跨中线且位于余留牙之前才归Ⅳ类，Ⅳ类没有亚类。${refs([2,3])}</p>`,
    '<a href="#sources" class="border">查看依据</a><button class="primary" data-act="settings">分型设置</button>');
}
// Local snapshots are opt-in. Rebuild imported data using known enums and FDI ids.
const storageKey='rpd.studio.1';
function validate(src){
  if(!src||!['upper','lower'].includes(src.jaw))throw Error();
  const d=RPD.fresh(src.jaw),all=arch(d.jaw);
  const list=(xs,valid)=>{
    if(!Array.isArray(xs)||xs.length>16||xs.some(n=>!all.includes(n)||!valid(n)))throw Error();
    return [...new Set(xs)];
  };
  d.missing=list(src.missing,n=>rank(n)<8);
  d.third=list(src.third,n=>rank(n)===8);
  d.omit=list(src.omit,n=>rank(n)===7&&d.missing.includes(n));
  d.avoid=list(src.avoid,n=>rank(n)<8&&!d.missing.includes(n));
  if(src.connector&&!majorOptions(d.jaw).includes(src.connector))throw Error();
  d.connector=src.connector||'';d.blockI=!!src.blockI;d.shallow=d.jaw==='lower'&&!!src.shallow;
  const p=design(d);
  for(const [id,b] of Object.entries(src.custom||{})){
    const n=Number(id);
    if(!p.avail.includes(n)||!b||!(rank(n)<4?['','C','I']:['','M','D','B']).includes(b.rest)||
      !['','M','D','B'].includes(b.guide)||!['',...Object.keys(clasps)].includes(b.clasp))throw Error();
    if((b.indirect&&(!b.rest||b.clasp))||(b.clasp&&!b.rest)||
       (['RPI','RPA'].includes(b.clasp)&&(!RPD.terminal(p,n)||b.rest!=='M'||b.guide!=='D'||rank(n)<4)))throw Error();
    d.custom[n]={rest:b.rest,clasp:b.clasp,guide:b.guide,indirect:!!b.indirect};
  }
  if(cases.some(c=>c.id===src.example&&c.jaw===d.jaw&&names(c.missing)===names(d.missing)))d.example=src.example;
  return d;
}
function library(){
  try{return JSON.parse(localStorage.getItem(storageKey)||'[]').map(a=>({date:String(a.date),doc:validate(a.doc)}))}
  catch{return []}
}
function saveLocal(){
  try{
    const list=library();
    list.unshift({date:new Date().toLocaleString('zh-CN',{hour12:false}),doc:current()});
    localStorage.setItem(storageKey,JSON.stringify(list));toast('已保存到本机「我的方案」');dialog.close();
  }catch{toast('浏览器无法保存，请导出可编辑文件。')}
}
function savedDialog(){
  const list=library();
  modal('我的方案',`<p>方案仅保存在当前浏览器中。跨设备使用时请导出可编辑文件。</p>
    ${rowLink('save','save','保存当前方案',jaws[jaw]+' · '+design(current()).label)}
    ${rowLink('import','import','导入方案','打开本工具导出的 .rpd.json 文件')}
    <hr><h3>本机已保存 · ${list.length}</h3>
    ${list.map((a,i)=>`<div class="snapshot"><button data-act="load-${i}"><b>${jaws[a.doc.jaw]} · ${design(a.doc).label}</b><small>${names(a.doc.missing)||'无缺牙'}　${esc(a.date)}</small></button>${btn('remove-'+i,'clear','删除此方案')}</div>`).join('')||'<p>尚无本地方案。</p>'}`);
}
function loadDoc(d){
  jaw=d.jaw;commit(d);dialog.close();resetView();panel='parts';
  if(location.hash!=='#studio')location.hash='studio';else render();
  toast('已载入'+jaws[jaw]+'方案');
}
$('#file').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>45000)throw Error();
    const data=JSON.parse(await file.text());
    if(data.format!=='rpd-design/1')throw Error();
    loadDoc(validate(data.design));
  }catch{modal('无法导入','<p>请选择本工具导出的有效 .rpd.json 方案文件。</p>',ok('import','重新选择'))}
  e.target.value='';
});
function exportMenu(){
  const d=current(),p=design(d);
  modal('导出设计',`<p>${jaws[jaw]} · ${p.label}　${names(d.missing)||'无缺牙'}</p>
    ${rowLink('png','export','高清 PNG','完整支架、牙位和图例，适合插入课件')}
    ${rowLink('svg','desk','矢量 SVG','可在 Illustrator 中继续编辑图形')}
    ${rowLink('print','print','打印 / 存为 PDF','含分型、设计清单、复核提醒的 A4 讲义')}
    ${rowLink('json','file','可编辑方案','导出 .rpd.json，可从「我的方案」载入')}
    <p>仅导出当前牙弓。图像和讲义始终显示完整支架及牙位，忽略临时隐藏的图层和模拟排牙效果。</p>`);
}
function svgFile(){
  const d=current(),p=design(d);
  const view=Drawing.render(d,p,{prefix:'output-'}).replace(/<g transform="[^"]*"><g data-tooth=[\s\S]+$/,'</svg>').replace('<svg ','<svg x="50" y="119" width="900" height="680" ');
  const entries=[['#ee8882','基托'],['#637ed3','连接体 / 邻面板'],['#13aa9a','卡环'],['#f7ab34','主要支托'],['#a573cd','间接固位'],['#675589','支点线']];
  const horizon=entries.map(([c,t],i)=>`<g transform="translate(${[66,180,378,496,654,811][i]} 850)">${i===5?'<path d="M0 -6h23" stroke="#675589" stroke-dasharray="5 3" stroke-width="3"/>':'<rect x="0" y="-19" width="20" height="18" rx="6" fill="'+c+'"/>'}<text x="30" y="-2" font-size="20">${t}</text></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="950" viewBox="0 0 1000 950" font-family="PingFang SC, Microsoft YaHei, sans-serif" fill="#243056">
    <rect x="0" y="0" width="1000" height="950" fill="#fff"/>
    <text x="50" y="56" font-size="32" font-weight="700">${jaws[jaw]} · ${p.label}</text><text x="950" text-anchor="end" y="54" font-size="22" fill="#4654cd">RPD 设计室   /   教学示意</text>
    <text x="50" y="97" font-size="20">${p.k?'拟修复  '+names(p.missing)+(p.ignored.length?'　不修复 '+names(p.ignored):'')+(d.third.length?'　第三磨牙作基牙 '+names(d.third):''):p.reason}</text>
    ${view}
    <text x="40" y="453" font-size="19">右 R</text><text x="960" y="453" text-anchor="end" font-size="19">L 左</text>
    ${horizon}<path d="M50 874h900" stroke="#ccd3e3"/>
    <text x="50" y="915" font-size="19">仅供教学讨论 · 未经独立临床审校 · 不可用于诊疗或加工</text>
    <text x="950" y="915" font-size="19" text-anchor="end" fill="#7c5061">${p.warnings.length?'有 '+p.warnings.length+' 项待复核，请查阅设计清单':''}</text></svg>`;
}
function download(blob,ext){
  const u=URL.createObjectURL(blob),a=document.createElement('a');
  a.download='RPD-'+jaws[jaw]+'-'+(order(current().missing).join('-')||'练习')+'.'+ext;a.href=u;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
  dialog.close();
}
function exportDesign(type){
  const d=current(),p=design(d);
  if(type==='json')return download(new Blob([JSON.stringify({format:'rpd-design/1',design:d},null,2)],{type:'application/json'}),'rpd.json');
  const svg=svgFile();
  if(type==='print'){
    const rows=p.k?RPD.rows(p):[],c=example(d);
    const caveats=[d.blockI?'I 杆通路受限':'',d.shallow?'舌侧空间受限':'',d.avoid.length?names(d.avoid)+' 不作基牙':'',d.third.length?names(d.third)+' 作基牙':''].filter(Boolean);
    $('#print').innerHTML=`<h1>可摘局部义齿设计练习　·　${jaws[jaw]}</h1><div class="printrow">${svg}
      <div><h2>${p.label}</h2><p>${p.reason}</p><p>${p.support}</p><p>${caveats.join('，')}</p>
      ${p.axis.length?'<p>假设支点线　'+p.axis.join(' – ')+'</p>':''}
      ${c?'<p>对照练习　'+c.title+'<br>图谱第 '+c.pages+' 页</p>':''}</div></div>
      <table>${p.k?'<thead><tr><th>设计项目</th><th>牙位（FDI）</th><th>示意部件</th></tr></thead>':''}<tbody>${rows.map(r=>'<tr>'+r.map(t=>'<td>'+(t||'全弓')+'</td>').join('')+'</tr>').join('')}</tbody></table>
      ${c&&JSON.stringify(d)===JSON.stringify(Lessons.load(c.id))?'<div class="printlesson"><h3>'+c.question+'</h3><p>'+c.lesson+'</p><p>动手练习　'+c.task+'</p></div>':''}
      ${p.warnings.length?'<h3>需要复核</h3><p>'+p.warnings.join(' ')+'</p>':''}
      <p>核查牙周与基牙条件、牙槽嵴和黏膜、咬合、共同就位道及倒凹。未经独立临床审校，不能用于诊疗或加工。</p>
      <small>郑元俐主编《可摘局部义齿设计图谱》第 3、4、6 章　|　https://1748982597ylx-beep.github.io/rpd-design/#sources</small>`;
    dialog.close();window.print();return;
  }
  const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
  if(type==='svg')return download(blob,'svg');
  const img=new Image(),u=URL.createObjectURL(blob);
  img.onload=()=>{
    const canvas=document.createElement('canvas');canvas.width=3000;canvas.height=2850;
    canvas.getContext('2d').drawImage(img,0,0,3000,2850);URL.revokeObjectURL(u);
    canvas.toBlob(b=>b?download(b,'png'):toast('导出失败，可改用 SVG。'),'image/png');
  };
  img.onerror=()=>{URL.revokeObjectURL(u);toast('导出失败，可改用 SVG。')};img.src=u;
}
function selectTooth(n,force=false){
  const d=copy(current());
  if(mode==='edit'&&!force){
    if(d.missing.includes(n)){toast('该牙已缺失。切到「选择缺牙」可恢复该牙。');return}
    return partEditor(n);
  }
  if(rank(n)===8)return settings();
  const manual=isManual(d);
  d.missing=d.missing.includes(n)?d.missing.filter(a=>a!==n):[...d.missing,n];
  d.omit=d.omit.filter(a=>a!==n);d.avoid=d.avoid.filter(a=>a!==n);
  d.custom={};d.connector='';d.example='';focus=0;pop=false;
  commit(d);render();
  if(manual)toast('已根据新缺隙重建部件，可撤销恢复原方案。');
}
function switchLayer(k){
  layers[k]=!layers[k];render();
}
function run(act){
  const d=copy(current()),[target,arg]=act.split('-');
  switch(target){
    case 'jaw':jaw=arg;focus=0;pop=false;zoom=1;break;
    case 'clear':commit(RPD.fresh(jaw));resetView();panel='parts';break;
    case 'undo':return goHistory(true);
    case 'redo':return goHistory(false);
    case 'edit':case 'missing':mode=target;focus=0;pop=false;
      if(target==='edit'&&!design(d).k){mode='missing';toast('先点选需要修复的缺牙。')}
      else if(mode==='edit'){panel='parts';if(layers.artificial)layers.artificial=false}
      break;
    case 'tooth':return selectTooth(+arg,true);
    case 'part':{
      const ids=arg.split(',').map(Number);
      if(ids.length===1)return partEditor(ids[0]);
      return modal('选择要修改的牙位',ids.map(n=>{
        const b=design(d).parts[n];
        return rowLink('pick-'+n,'tooth',n+' · '+jaws[jaw]+(side(n)<0?'右':'左')+'侧',[rests[b.rest],clasps[b.clasp],b.guide?RPD.shortGuide[b.guide]+'邻面板':''].filter(Boolean).join(' · '));
      }).join(''));
    }
    case 'pick':return partEditor(+arg);
    case 'applyPart':return savePart(false);
    case 'defaultPart':return savePart(true);
    case 'toggle':return switchLayer(arg);
    case 'layers':pop=!pop;break;
    case 'showall':layers={...Drawing.defaults};pop=false;break;
    case 'archonly':layers=Object.fromEntries(Object.keys(layers).map(k=>[k,k==='numbers']));pop=false;break;
    case 'artificial':layers.artificial=!layers.artificial;pop=false;break;
    case 'in':case 'out':case 'fit':{
      const v=$('.viewport');
      diagramState=[(v.scrollLeft+v.clientWidth/2)/v.scrollWidth,(v.scrollTop+v.clientHeight/2)/v.scrollHeight];
      zoom=target==='fit'?1:Math.min(2.5,Math.max(1,zoom+(target==='in'?.25:-.25)));break;
    }
    case 'expand':expanded=!expanded;zoom=1;pop=false;break;
    case 'rule':return explain();
    case 'settings':return settings();
    case 'applySettings':return applySettings();
    case 'reset':d.custom={};d.connector='';commit(d);focus=0;layers={...Drawing.defaults};toast('已按当前分型和设计条件重新生成');break;
    case 'parts':case 'why':panel=target;render();if(matchMedia('(max-width: 900px)').matches) $('.inspector')?.scrollIntoView({block:'start'});return;
    case 'restore':openCase(arg);break;
    case 'filter':filter=+arg;break;
    case 'saved':return savedDialog();
    case 'save':return saveLocal();
    case 'load':return loadDoc(library()[+arg].doc);
    case 'remove':return modal('删除本机方案','<p>删除后无法从本机列表恢复，当前工作台内容不受影响。</p>',ok('delete-'+arg,'确认删除'));
    case 'delete':{const list=library();list.splice(+arg,1);localStorage.setItem(storageKey,JSON.stringify(list));return savedDialog()}
    case 'export':return exportMenu();
    case 'png':case 'svg':case 'json':case 'print':return exportDesign(target);
    case 'import':return $('#file').click();
    case 'close':dialog.close();return;
  }
  render();
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]'),n=e.target.closest('[data-tooth]');
  if(pop&&!e.target.closest('.layerbox,[data-act="layers"]')){
    pop=false;$('.layerbox')?.remove();$('.corner button')?.classList.remove('selected');
    $('.corner button')?.setAttribute('aria-expanded','false');
  }
  if(a)return run(a.dataset.act);
  if(n)return selectTooth(+n.dataset.tooth);
  if(e.target===dialog){
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  }
});
dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  activeDialog='';
  if(focus){const n=focus;focus=0;render();$('[data-tooth="'+n+'"]')?.focus({preventScroll:true})}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='major'){
    if(!t.value)return;
    const d=copy(current());d.connector=t.value;commit(d);layers.frame=true;render();$('#major')?.focus({preventScroll:true});
  }
  if(t.dataset.layer){switchLayer(t.dataset.layer);$('#lay-'+t.dataset.layer)?.focus({preventScroll:true})}
  if(t.id==='jawFilter'){jawFilter=t.value;render()}
  if(activeDialog==='part')syncEditor(t.id);
});
document.addEventListener('keydown',e=>{
  if(dialog.open||page!=='studio')return;
  if(e.key==='Escape'&&(pop||expanded)){if(pop)pop=false;else{expanded=false;zoom=1}render();return}
  if(e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();goHistory(!e.shiftKey)}
  const tooth=e.target.closest('[data-tooth]');
  if(tooth&&(e.key==='Enter'||e.key===' ')){
    e.preventDefault();const n=tooth.dataset.tooth;selectTooth(+n);
    if(!dialog.open)$('[data-tooth="'+n+'"]')?.focus({preventScroll:true});
  }
});
window.addEventListener('hashchange',route);route();
})();

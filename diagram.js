/* Occlusal diagram in local tooth coordinates. +x is distal, +y is oral.
   Draw once in arch space. Reflect the mandibular arch but never its labels. */
const Drawing = (()=>{
  const {side,rank,arch,order}=RPD;
  const fmt=n=>Math.round(n*100)/100;
  const attr=o=>Object.entries(o).map(([k,v])=>' '+k+'="'+v+'"').join('');
  const g=(body,a={})=>'<g'+attr(a)+'>'+body+'</g>';
  const path=(d,fill='none',o={})=>'<path d="'+d+'" fill="'+fill+'"'+attr(o)+'/>';
  const line=(d,c,w,more={})=>path(d,'none',{stroke:c,'stroke-width':w,...more});
  const ellipse=(cx,cy,rx,ry,fill,o={})=>'<ellipse'+attr({cx,cy,rx,ry,fill,...o})+'/>';
  const text=(x,y,t,o={})=>'<text'+attr({x,y,'text-anchor':'middle',...o})+'>'+t+'</text>';
  const at=([x,y])=>fmt(x)+','+fmt(y);
  const url=id=>'url(#'+id+')';
  const enamel='#b9a999', frame='#354ca1', arm='#04776f';
  const geoU=[null,[32,86,9,61,51],[89,101,23,50,50],[140,132,43,56,63],[178,183,65,54,73],[198,240,76,55,71],[211,311,82,81,87],[218,395,87,76,83],[220,473,89,70,77]];
  const geoL=[null,[24,84,6,45,47],[72,95,20,47,50],[119,122,41,54,62],[156,172,62,55,61],[178,229,75,57,65],[194,303,82,87,81],[202,391,87,81,80],[204,472,89,73,75]];
  function loc(jaw,n){
    const [dx,y,a,w,h]=(jaw==='upper'?geoU:geoL)[rank(n)], s=side(n),x=350+s*dx;
    const C=Math.cos(a*Math.PI/180),S=Math.sin(a*Math.PI/180);
    const point=(u,v)=>[fmt(x+s*(C*u-S*v)),fmt(y+S*u+C*v)];
    return {x,y,a,w,h,s,point,trans:'translate('+x+' '+y+') scale('+s+' 1) rotate('+a+')',scale:'scale('+fmt(w/60)+' '+fmt(h/60)+')'};
  }
  function gradient(id,colors,radial=false,inverse=false) {
    const tag=radial?'radialGradient':'linearGradient';
    const dims=radial?'cx="43%" cy="40%" r="65%"':(inverse?'x2="85%" y2="100%"':'x2="0%" y2="100%"');
    return '<'+tag+' id="'+id+'" '+dims+'>'+colors.map((c,i)=>'<stop offset="'+(100*i/(colors.length-1))+'%" stop-color="'+c+'"/>').join('')+'</'+tag+'>';
  }
  function defs(){
    return '<defs>'+
      gradient('gum',['#fff1ed','#ffe1dd','#f1b6b5','#db8e91'],true)+
      gradient('mucosa',['#fff1eb','#ffe7e1','#ffdbd6','#f7b8b4'],true)+
      gradient('ridge',['#d99895','#f9c6c3','#ffdad2','#eda6a6'],false,true)+
      gradient('outer',['#fffcf4','#faf4e9','#f3eada','#e3d3bf','#fffaee'],true)+
      gradient('cusp',['#ffffff','#fffcf4','#f7efdf','#dfccb4'],true)+
      gradient('rim',['#fff','#fffbf5','#f4e8d5','#e5d5c3'])+
      gradient('metal',['#b3cbff','#869fef','#708ce1','#5370cb','#7f99f0'],false,true)+
      gradient('band',['#ffc2b0','#ffaaa0','#ff9b91','#f6807d'],false,true)+
      gradient('gold',['#ffe69c','#ffb944','#f39b21'])+
      gradient('claspInk',['#58daca','#19ac9c','#04867e'])+
      '<pattern id="mesh" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V13H13" stroke="#ae4651" stroke-opacity=".62" stroke-width="3.6" fill="none"/></pattern>'+
      '<filter id="shadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#843a37" flood-opacity=".22"/></filter>'+
      '</defs>';
  }
  const incisor='M-29 -13 Q-29 -24 -21 -25 Q0 -31 22 -24 Q30 -21 29 -11 C28 2 21 17 10 25 Q0 31 -12 25 Q-28 12 -29 -13Z';
  const canine='M-28 -6 Q-27 -17 -17 -21 L-5 -28 Q0 -31 6 -28 L22 -18 Q31 -12 28 -2 L21 17 Q17 27 6 29 Q-4 32 -14 25 Q-26 17 -28 -6Z';
  const premolar='M-28 -9 Q-27 -23 -12 -27 Q0 -32 12 -27 L22 -22 Q30 -17 28 -6 Q27 8 23 18 Q20 28 4 29 Q-13 31 -21 22 Q-28 13 -28 -9Z';
  const maxMolar='M-28 -14 Q-26 -28 -15 -29 Q-7 -31 2 -27 Q17 -30 24 -20 C30 -11 26 -5 29 6 Q32 23 22 27 Q14 31 4 26 Q-6 30 -18 24 Q-29 21 -29 10 Q-31 -1 -28 -14Z';
  const mandMolar='M-29 -15 Q-26 -30 -12 -28 Q-6 -28 -4 -26 Q6 -30 15 -24 Q25 -23 29 -12 Q32 -2 27 6 Q26 22 14 26 Q8 29 1 26 Q-14 31 -23 24 Q-32 16 -28 3 Q-31 -3 -29 -15Z';
  function outline(r,up){
    return r<3?incisor:r===3?canine:r<6?premolar:up?maxMolar:mandMolar;
  }
  function tooth(r,up){
    let inside='',grooves='';
    const cusp=d=>path(d,url('cusp'),{opacity:'.88'});
    if(r<4){
      const dog=r===3;
      inside+=path(dog?'M-26 -7 Q-24 -16 -4 -26 Q0 -29 6 -25 L22 -15 Q28 -10 25 -4 Q9 -7 0 -15 Q-9 -8 -26 -7Z':'M-27 -13 Q-27 -22 -19 -23 Q0 -27 19 -23 Q27 -22 27 -13 Q0 -8 -27 -13Z',url('rim'));
      inside+=line(dog?'M-20 -14L-2 -23Q1 -25 6 -22 L20 -13':'M-21 -19 Q1 -23 21 -18','#fff',3.2);
      inside+=cusp('M-24 -6 Q-15 10 -6 11 Q0 8 8 12 Q20 7 24 -6 Q20 16 8 24 Q-3 30 -11 21 Q-20 14 -24 -6Z');
      if(dog)inside+=cusp('M-9 13 Q-1 2 0 -14 Q5 4 12 12 Q6 25 -9 13Z');
      grooves=dog?'M-16 -4 Q-15 6 -9 8 M9 8 Q14 6 17 -4':'M-17 -5 Q-10 10 -3 9 Q1 6 6 10 Q14 5 17 -5';
    } else if(r<6){
      inside+=cusp('M-23 -13 Q-20 -23 -2 -27 Q18 -25 23 -15 Q23 -7 15 -3 Q4 -4 0 0 Q-13 -3 -17 -2 Q-26 -5 -23 -13Z');
      inside+=cusp('M-20 10 Q-16 0 -8 3 Q2 6 13 2 Q21 3 21 14 Q16 27 0 26 Q-21 24 -20 10Z');
      inside+=line('M-16 -16 Q-10 -23 1 -22 M-13 16 Q-6 12 -5 11','#fff',2.7);
      grooves=r===5?'M-16 -5 L-12 0 L-4 1 L0 0 L12 1 L18 -5 M-16 6 L-12 0 M12 1 L16 6':'M-20 -5 L-16 0 L-7 1 Q0 -1 7 1 L15 0 L19 -5 M-19 6 L-16 0 M15 0 L18 6';
      if(!up&&r===5)grooves+=' M0 0 Q4 5 2 13 L4 19';
    } else {
      inside+=cusp('M-24 -14 Q-20 -28 -8 -26 Q4 -25 -1 -9 Q-2 0 -14 -1 Q-24 -3 -24 -14Z');
      inside+=cusp('M3 -20 Q14 -28 22 -16 Q27 -5 12 0 Q-2 -3 3 -20Z');
      inside+=cusp('M-24 8 Q-18 -2 -8 2 Q6 6 2 16 Q0 26 -13 23 Q-26 20 -24 8Z');
      inside+=cusp('M7 7 Q17 1 23 6 Q30 19 18 24 Q1 25 7 7Z');
      inside+=line('M-20 -14 Q-18 -21 -11 -21 M7 -15 Q11 -19 15 -17 M-17 11 Q-14 7 -9 8 M12 12 L16 10','#fff',2.6);
      grooves=up?'M-21 -6 L-16 -2 L-7 -1 L-3 -4 Q0 -8 1 -18 M-16 -2 L-19 4 M-7 -1 L-2 3 L4 4 M3 16 L7 9 Q12 5 14 2 L21 0 M14 2 L16 -5':'M-20 -4 L-16 1 L-8 0 L-3 2 L2 0 L12 2 L17 -2 M-3 2 L-3 -4 L-1 -10 L-3 -18 M2 0 L1 7 L3 16 M-17 7 L-16 1 M12 2 L18 8';
      if(r===6&&!up)grooves+=' M12 2 L10 -5 L15 -12';
    }
    return path(outline(r,up),url('outer'),{stroke:enamel,'stroke-width':1.3})+
      inside+line(grooves,'#d0bba2',2.9,{opacity:'.27'})+line(grooves,'#b4a18c',1.05,{opacity:'.84'});
  }
  function gum(jaw,h){
    const up=jaw==='upper',bottom=h-46;
    let body='';
    if(up){
      body=path('M73 '+(bottom-35)+' Q66 188 148 111 C200 46 281 34 350 34 C419 34 500 46 552 111 Q634 188 627 '+(bottom-35)+' Q624 '+(bottom+18)+' 556 '+bottom+' Q350 '+(bottom-57)+' 144 '+bottom+' Q76 '+(bottom+18)+' 73 '+(bottom-35)+'Z',url('gum'),{stroke:'#df9b99','stroke-width':1.4});
      body+=path('M149 '+(bottom-18)+' Q154 213 226 159 Q350 66 474 159 Q546 213 551 '+(bottom-18)+' Q350 '+(bottom-60)+' 149 '+(bottom-18),url('mucosa'));
      for(const s of [1,-1]){
        let folds='';
        for(let i=0;i<5;i++){
          const y=144+i*15;
          const d='M363 '+y+' q18 -8 31 2 t31 -2 q15 -7 '+(20+i*5)+' 1';
          folds+=line(d,'#e2a8a0',4,{opacity:'.33'})+line(d,'#fff9f4',2,{transform:'translate(0 2)',opacity:'.65'});
        }
        body+=g(folds,{transform:s===1?'':'translate(700 0) scale(-1 1)'});
      }
      body+=line('M350 118 Q346 182 350 '+(bottom-65),'#dfa59f',2.4,{opacity:'.52'})+ellipse(350,126,6,11,'#f5bcb2');
    } else {
      body=path('M94 '+(bottom-34)+' Q91 195 161 115 Q223 33 350 37 Q477 33 539 115 Q609 195 606 '+(bottom-34)+' C606 '+(bottom+16)+' 512 '+(bottom+23)+' 490 '+(bottom-16)+' C474 286 483 159 350 159 C217 159 226 286 210 '+(bottom-16)+' C188 '+(bottom+23)+' 94 '+(bottom+16)+' 94 '+(bottom-34)+'Z',url('ridge'),{stroke:'#dd9897','stroke-width':1.7});
    }
    return body;
  }
  // A continuous band following the actual arch, including adjacent missing teeth.
  function ribbon(ids,locate,lo,hi,margin=0){
    const edge=f=>ids.flatMap(n=>{
      const {point,h,s,w}=locate(n), y=h*f;
      return [-1,0,1].map(a=>point(a*s*(w*.5+margin),y));
    });
    const pts=edge(lo).concat(edge(hi).reverse());
    return 'M'+pts.map(at).join(' L')+' Z';
  }
  function major(id,end){
    if(!id)return '';
    const outer='M187 '+(end-4)+' C185 213 214 140 309 132 Q350 127 391 132 C486 140 515 213 513 '+(end-4);
    const back=' Q512 '+(end+14)+' 495 '+(end+11)+' Q350 '+(end-13)+' 205 '+(end+11)+' Q188 '+(end+14)+' 187 '+(end-4)+' Z';
    let d;
    if(id==='strap')d='M182 229 Q184 213 203 217 Q350 252 497 217 Q516 213 518 229 L518 333 Q518 350 498 346 Q350 311 202 346 Q182 350 182 333 Z';
    if(id==='ap')d=outer+back+' M233 '+(end-61)+' Q231 195 299 183 Q350 174 401 183 Q469 195 467 '+(end-61)+' Q468 '+(end-44)+' 452 '+(end-46)+' Q350 '+(end-57)+' 248 '+(end-46)+' Q232 '+(end-44)+' 233 '+(end-61)+'Z';
    if(id==='full')d=outer+back;
    if(id==='horse')d=outer+' q-5 15 -35 5 C453 325 491 190 350 180 C209 190 247 325 222 '+(end+1)+' Q190 '+(end+11)+' 187 '+(end-4)+'Z';
    if(id==='bar')d='M208 '+end+' C213 228 241 153 350 151 C459 153 487 228 492 '+end+' q-8 15 -23 0 C463 233 439 175 350 175 C261 175 237 233 231 '+end+' q-15 15 -23 0Z';
    if(id==='plate')d='M196 '+end+' C200 200 230 95 350 100 C470 95 500 200 504 '+end+' q-15 19 -38 0 C459 237 433 170 350 172 C267 170 241 237 234 '+end+' q-23 19 -38 0Z';
    return path(d,url('metal'),{stroke:frame,'stroke-width':2.7,'fill-rule':'evenodd'})+
      line(d,'#fff',1.6,{transform:'translate(0 2)',opacity:'.39'});
  }
  function anchor(n,id,end,point){
    const [x,y]=point;
    const s=side(n),r=rank(n);
    if(id==='strap')return [350+s*Math.min(152,Math.abs(x-350)),Math.min(322,Math.max(247,y))];
    const low=['plate','bar'].includes(id),u=id==='plate'?138:low?163:155;
    const centers=low?[[0,0],[20,u],[57,u+10],[94,u+37],[115,221],[123,260],[126,309],[128,394],[128,465]]:
      [[0,0],[25,u],[76,161],[114,188],[132,220],[140,252],[141,311],[143,394],[143,465]];
    const [dx,ty]=centers[r];
    return [350+s*dx,Math.min(end-4,ty)];
  }
  function rail(d,width=12){
    return line(d,frame,width+3)+line(d,'#829ee6',width)+line(d,'#c6d9ff',width*.24,{opacity:.8});
  }
  function restpt(b,w,h){
    if(['C','I'].includes(b.rest))return [0,b.rest==='I'?-h*.26:h*.23];
    return [w*(b.rest==='D'?.33:-.33),1];
  }
  function subparts(b,l,show){
    const {w,h}=l;
    let body='';
    const P=(x,y)=>at([x*w,y*h]);
    const metalArm=(d,width=6)=>line(d,'#076962',width+2.6)+line(d,'#23baa9',width)+line(d,'#86ebd9',1.7,{opacity:.83});
    if(show.guide&&b.guide)for(const i of b.guide==='B'?[-1,1]:[b.guide==='D'?1:-1]){
      body+=rail('M'+P(i*.45,-.19)+' Q'+P(i*.54,.04)+' '+P(i*.4,.32),6.8);
    }
    if(show.clasp&&b.clasp){
      const type=b.clasp;
      const sign=type==='RPI'||type==='RPA'||b.rest==='D'?1:-1;
      let clasp='';
      if(type==='RPI'){
        clasp+=metalArm('M'+P(.88,-.27)+' Q'+P(.84,-.68)+' '+P(.51,-.69)+' L'+P(.03,-.69)+' Q'+P(-.10,-.69)+' '+P(-.10,-.55)+' L'+P(-.10,-.39),6.6);
        clasp+=ellipse(-.10*w,-.39*h,5.5,4.3,url('claspInk'),{stroke:arm,'stroke-width':1.5});
      } else {
        const d='M'+P(.39,.21)+' C'+P(.63,-.24)+' '+P(.32,-.55)+' '+P(.06,-.51)+' Q'+P(-.2,-.51)+' '+P(-.32,type==='RPA'?-.35:-.41);
        clasp+=metalArm(d,type==='W'?3.5:6.3);
        if(type==='RPA')clasp+=ellipse(-.32*w,-.35*h,4,4,'#0f998b');
      }
      if(!['RPI','RPA'].includes(type))clasp+=metalArm('M'+P(.41,.17)+' Q'+P(.24,.63)+' '+P(-.26,.43),type==='W'?4:6);
      body+=g(clasp,{transform:'scale('+sign+' 1)'});
    }
    if(b.rest && (b.indirect?show.indirect:show.rest)){
      const fill=b.indirect?'#ad7ae2':url('gold'),stroke=b.indirect?'#63379c':'#a96015';
      for(const rest of b.rest==='B'?['M','D']:[b.rest]){
        const [u,v]=restpt({...b,rest},w,h);
        const symbol=rest==='C'?'M-12 -2 Q-10 -10 0 -5 Q9 -10 12 -2 Q10 7 0 7 Q-10 7 -12 -2Z':
          'M-10 -8 Q-10 -13 -4 -10 L10 -4 Q16 0 10 5 L-4 10 Q-10 12 -10 6Z';
        body+=g(path(symbol,fill,{stroke,'stroke-width':2.1})+line('M-6 -4 L1 -2','#fff',2.3,{opacity:.65}),
          {transform:'translate('+u+' '+v+') scale('+(rest==='D'?-1:1)+' 1)'});
      }
    }
    return body;
  }
  const defaults={frame:true,base:true,rest:true,clasp:true,guide:true,indirect:true,axis:true,numbers:true,artificial:false};
  function render(d,p,opt={}){
    const show={...defaults,...opt.layers},up=d.jaw==='upper',tiny=!!opt.mini;
    const h=d.third.length?576:500, id=p.connector;
    const cache={},L=n=>cache[n]||=loc(d.jaw,n);
    const items=[...Object.keys(p.parts).map(Number),...p.missing];
    const end=Math.min(h-77, Math.max(up?300:242,...items.map(n=>L(n).y-10)));
    let tissue=gum(d.jaw,h),minor='',bases='',teeth='',parts='',labels='',hits='',axis='';
    for(const n of p.visible){
      const l=L(n), {x,y,point,w,h:dh,s,trans,scale}=l;
      const absent=d.missing.includes(n),b=p.parts[n],ignored=p.ignored.includes(n),avoid=d.avoid.includes(n);
      const sel=opt.selected===n;
      const shape=outline(rank(n),up);
      const shapeGroup=content=>g(g(content,{transform:scale}),{transform:trans});
      if(!absent)tissue+=shapeGroup(path(shape,'#df9d99',{stroke:'#f9c8bd','stroke-width':13,opacity:'.38'}));
      if(!absent||(absent&&show.artificial&&!ignored)){
        const body=tiny?path(shape,'#fffaf0',{stroke:enamel,'stroke-width':1.6}):tooth(rank(n),up);
        teeth+=shapeGroup(body+(absent?path(shape,'#8fcbe7',{'fill-opacity':.25,stroke:'#277d9d','stroke-width':2.1}):''));
      }else if(ignored||!show.base){
        teeth+=shapeGroup(path(shape,'#fff',{'fill-opacity':.46,stroke:ignored?'#817677':'#c76157','stroke-width':2.6,'stroke-dasharray':'5 4'}));
        teeth+=line('M'+(x-9)+' '+(y-9)+' l18 18 M'+(x+9)+' '+(y-9)+' l-18 18',ignored?'#857677':'#c76157',3.7);
      }
      if(b){
        const above=[];
        if(id&&show.frame){
          const join=point(0,dh*.39);
          const a=anchor(n,id,end,join);
          for(const r of b.rest==='B'?['M','D']:[b.rest]){
            const [u,v]=r?restpt({...b,rest:r},w,dh):[0,dh*.35];
            const v1=point(u,dh*.47),v2=point(u,v);
            const t=rank(n)<4?u:u*1.31,turn=point(t,dh*.34);
            const stem='M'+at(a)+' Q'+at(point(t,dh*.65))+' '+at(turn);
            minor+=rail(stem,10);
            if(r&&(b.indirect?show.indirect:show.rest))above.push(rail('M'+at(v1)+' Q'+at(turn)+' '+at(v2),7.8));
          }
          if(b.guide&&show.guide){
            for(const j of b.guide==='B'?[-1,1]:[b.guide==='M'?-1:1]){
              minor+=rail('M'+at(a)+' Q'+at(point(w*j*.44,dh*.53))+' '+at(point(w*j*.44,dh*.20)),8);
            }
          }
        }
        parts+=above.join('')+g(subparts(b,l,show),{transform:trans});
      }
      if(avoid)parts+=ellipse(x,y,10,10,'#6a7388',{stroke:'white','stroke-width':2})+line('M'+(x-5)+' '+y+'h10','#fff',3);
      const [nx,ny]=point(0,-dh*.5-46),fy=up?ny:h-ny;
      if(!tiny){
        const drawn=show.numbers;
        const emphasis=absent||sel;
        const clr=sel?'#394cca':ignored?'#747989':absent?'#c04b4c':'#414c65';
        if(drawn)labels+=g((emphasis?'<rect x="-19" y="-14" width="38" height="28" rx="8" fill="'+(sel?'#e1e7ff':ignored?'#e6e7ec':'#ffe4e1')+'"/>':'')+
          text(0,6.5,n,{fill:clr,'class':'notation','font-size':19,'font-weight':emphasis?750:560}),{transform:'translate('+nx+' '+fy+')'});
        const full= n+' '+(absent?ignored?'缺失不修复':'缺失拟修复':avoid?'余留牙不作基牙':rank(n)===8?'第三磨牙作基牙':'余留牙');
        const zone=ellipse(x,y,w/2+3,dh/2+3,'transparent',{'class':'hit-crown',transform:'rotate('+(s*l.a)+' '+x+' '+y+')'})+
          (drawn?ellipse(nx,ny,23,19,'transparent')+line('M'+at([nx,ny])+'L'+at([x,y]),'transparent',29):'');
        if(sel)parts+=shapeGroup(path(shape,'none',{stroke:'#4254dc','stroke-width':3.6,'stroke-dasharray':'6 4'}));
        hits+=g('<title>'+full+'</title>'+zone,{'data-tooth':n,role:'button',tabindex:0,'aria-label':full,'aria-pressed':String(absent)});
      }
    }
    for(const gap of p.spans){
      if(show.base){
        const d1=ribbon(gap.teeth,L,-.53,.54,.6),d2=ribbon(gap.teeth,L,-.33,.34,-5);
        bases+=path(d1,url('band'),{stroke:'#cc6762','stroke-width':6})+line(d1,'#ffd4bd',2.6)+
          path(d2,url('mesh'),{stroke:'#b65255','stroke-width':2.7});
      }
      if(show.frame&&id){
        const ends=[...new Set([gap.teeth[0],gap.teeth.at(-1),...gap.teeth.filter(n=>rank(n)===3)])];
        for(const n of ends){
          const l=L(n),start=l.point(0,l.h*.34);
          minor+=rail('M'+at(start)+' L'+at(anchor(n,id,end,start)),15);
        }
      }
    }
    if(show.axis&&p.axis.length===2){
      const [a,b]=p.axis.map(n=>{const l=L(n);return l.point(...restpt(p.parts[n],l.w,l.h))});
      const dx=(b[0]-a[0])*.085,dy=(b[1]-a[1])*.085;
      const d1='M'+at([a[0]-dx,a[1]-dy])+'L'+at([b[0]+dx,b[1]+dy]);
      axis=line(d1,'#fff',5,{opacity:.8})+line(d1,'#675589',2.9,{'stroke-dasharray':'9 7'})+
        [a,b].map(([x,y])=>ellipse(x,y,4.6,4.6,'#675589',{stroke:'white','stroke-width':2})).join('');
    }
    const reflect=up?'':'translate(0 '+h+') scale(1 -1)';
    const inner=tissue+minor+(show.frame?major(id,end):'')+bases+
      g(teeth,tiny?{}:{filter:url('shadow')})+axis+parts;
    const vb=tiny?'53 17 594 '+(h-34):' -14 -15 728 '+(h+30);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb+'" fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="Arial, PingFang SC, sans-serif" aria-label="'+RPD.jaws[d.jaw]+'牙弓 '+p.label+'">'+defs()+g(inner,{transform:reflect})+labels+g(hits,{transform:reflect})+'</svg>';
    return opt.prefix?svg.replace(/\bid="/g,'id="'+opt.prefix).replace(/url\(#/g,'url(#'+opt.prefix):svg;
  }
  return {render,defaults,loc};
})();
if(typeof module!=='undefined')module.exports=Drawing;

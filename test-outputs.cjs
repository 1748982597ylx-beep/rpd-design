'use strict';
// Exercise file serialization and print templates without accessing a browser or the network.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const elems={};
function query(q){
  if(q==='.viewport')return null;
  return elems[q] ||= {addEventListener(){},innerHTML:'',open:false,close(){},classList:{toggle(){}}};
}
const ctx=vm.createContext({
  document:{querySelector:query,querySelectorAll:()=>[],addEventListener(){},body:query('body')},
  window:{scrollTo(){},addEventListener(){},print(){}},location:{hash:''}
});
for(const f of ['engine.js','lessons.js','diagram.js','icons.js'])vm.runInContext(read(f),ctx);
vm.runInContext(read('app.js').replace('route();\n})();','route();\nthis.testAPI={openCase,validate,current,render,exportDesign,svgFile,Lessons};\n})();'),ctx);
const api=ctx.testAPI, prints=[];
for(const entry of api.Lessons.cases){
  api.openCase(entry.id);api.render();
  const html=query('#app').innerHTML;
  assert(html.includes(entry.question)&&html.includes(entry.lesson));
  assert(html.includes('与图谱和文献对照')&&!html.includes('undefined'));
  const state=api.current();
  assert.deepEqual(api.validate(JSON.parse(JSON.stringify(state))),state);
  assert.throws(()=>api.validate({...state,connector:'bad'}));
  assert.throws(()=>api.validate({...state,missing:[11,41]}));
  const svg=api.svgFile();
  assert(svg.startsWith('<svg ')&&svg.endsWith('</svg>'));
  assert(!/undefined|NaN|data-tooth|tabindex|\uFFFD/.test(svg));
  assert(svg.includes('url(#output-'));
  api.exportDesign('print');
  const out=query('#print').innerHTML;
  assert(out.includes(svg)&&out.includes('基托')&&out.includes('大连接体'));
  prints.push(out);
}
if(process.argv[2]){
  const dir=process.argv[2];fs.mkdirSync(dir,{recursive:true});
  const css=read('styles.css');
  for(const [i,print] of prints.entries()){
    fs.writeFileSync(path.join(dir,String(i)+'.html'),'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>'+css+'</style><body><div id="print">'+print+'</div></body></html>');
  }
}
console.log('OK · '+prints.length+' lesson panels, file round trips, SVG exports and print templates');

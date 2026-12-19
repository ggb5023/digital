let inset=null;
'use strict';
const $=id=>document.getElementById(id), D=Object.assign(window.MAPS,{start:document.body.dataset.page}), {nodes:N,pages:P,articles:A}=D, p=P[D.start], V=$('view'), W=$('world'), C=$('canvas'), B=$('body'), side=$('panel');
const el=(tag,txt='',cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;return e};
const btn=(t,f,c='')=>{const b=el('button',t,c);b.onclick=f;return b};
const link=(t,url,blank=false)=>{let a=el('a',t);a.href=url;if(blank){a.target='_blank';a.rel='noopener'}return a};
const url=(page,k='')=>P[page].file.split('/').map(encodeURIComponent).join('/')+(k?'#'+encodeURIComponent(k):'');
const kb=(k='')=>'../总知识树/index.html#'+encodeURIComponent(k);
const route=p.route?.split(' '),labels=p.labels?.split('|');
const edges=p.paths || p.flow || (route?route.slice(1).map((v,i)=>[route[i],v,labels[i],'call',true]):D.edges);
const parents=new Map(), visible=new Map(), rows=new Map(), tips=new Map();
function index(rs,par=''){for(const row of rs)for(const k of row){parents.set(k,par);index(N[k].rows,k)}}
if(p.stack){
 for(const id of p.ids)parents.set(id,'');
 for(const [parent,ids] of Object.entries(p.sections))for(const id of ids)parents.set(id,parent);
}else index(p.rows);
function chain(k){const a=[];while(k){a.unshift(k);k=parents.get(k)}return a}
function pageFor(k){if(N[k].fields)return N[k].jump;return N[k].focusMap||['service','home',...Object.keys(P)].find(i=>P[i].ids.includes(k))}
function target(k){while(k&&!visible.has(k))k=parents.get(k);return k}
function go(k){if(p.tables&&N[k].fields&&visible.has(k)){locate(k);return}if(!parents.has(k)){location.href=url(pageFor(k),k);return}locate(k)}
function right(){return V.clientWidth-(side.hidden?0:side.offsetWidth)}
const shape={db:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0"/>',tool:'<path d="M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10"/>',agent:'<rect x="3" y="6" width="18" height="15" rx="4"/><path d="M12 2v4M8 12v3m8-3v3M0 13h3m18 0h3"/>'};
let opened=new Set(p.opened),sel='',hover='',tx=0,ty=0,z=1,shift=0,pinned=false,drag=null,fitMode=true;
function apply(){
 W.style.transform='translate('+(tx+shift)+'px,'+ty+'px) scale('+z+')';$('percent').textContent=Math.round(z*100)+'%';
}
function avoid(){
 shift=0;
 if(!side.hidden&&visible.has(sel)){
  const r=rect(visible.get(sel).firstChild),max=right()-14;
  if((r.x+r.w)*z+tx>max)shift=Math.max(12-r.x*z-tx,max-(r.x+r.w)*z-tx);
 }
 apply()
}
function fit(){
 z=Math.min((right()-12)/W.offsetWidth,(V.clientHeight-10)/W.offsetHeight,1.18);
 tx=(right()-W.offsetWidth*z)/2;ty=Math.max(0,(V.clientHeight-W.offsetHeight*z)/2);fitMode=true;avoid()
}
function zoom(value,x=right()/2,y=V.clientHeight/2){
 const zz=Math.min(2.7,Math.max(.025,value));
 tx=x-(x-tx-shift)*zz/z-shift;ty=y-(y-ty)*zz/z;z=zz;fitMode=false;apply()
}
function rect(e){
 const b=e.getBoundingClientRect(),a=W.getBoundingClientRect();
 return {x:(b.left-a.left)/z,y:(b.top-a.top)/z,w:b.width/z,h:b.height/z}
}
function minWidth(k){
 const n=N[k],base=D.start==='home'&&n.rows.flat().some(a=>N[a].rows.length)&&['loop','runtime','web','java','mq'].includes(k)?Math.max(242,(n.w||1)*162):n.w?Math.round(n.w*162):n.tool?235:152;
 if(inset?.owner===k)return Math.max(base,P[inset.key].width+176);if(!opened.has(k)||!n.rows.length)return base;
 const gap=k==='agent'?31:18;
 return Math.max(base,...n.rows.map(row=>row.reduce((w,v)=>w+minWidth(v),0)+gap*(row.length-1)+(n.kind==='band'?270:44)))
}
function layout(rs,host,lvl=0){
 rs.forEach((keys,i)=>{
  const row=el('div','','row');
  row.style.gridTemplateColumns=keys.map(k=>'minmax('+minWidth(k)+'px,'+(N[k].w||1)+'fr)').join(' ');
  host.append(row);
  keys.forEach((k,j)=>{
   const n=N[k],branch=n.rows.length>0,expanded=branch&&opened.has(k);
   const b=el('section','','box lvl'+lvl+' '+(n.kind||'')+(expanded?' expanded':'')+(n.ext?' extend':'')+(n.tool?' tool':''));
   const h=el('div','','head');b.dataset.id=k;visible.set(k,b);rows.set(k,{i,j,row});
   h.tabIndex=0;h.title=n.ext?'扩展点：'+n.ext:n.title;h.setAttribute('role','button');
   const icon=shape[n.tool?'tool':n.kind];
   if(icon)h.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">'+icon+'</svg>';
   if(route&&route.includes(k))h.append(el('span',String(route.indexOf(k)+1).padStart(2,'0'),'ordinal'));
   const copy=el('div','','copy');copy.append(el('strong',n.title));if(n.note)copy.append(el('small',n.note));


   if(p.diagram&&!p.tables&&n.body.length)copy.append(el('div',n.body[0],'blurb'));
   h.append(copy);
   if(n.jump&&n.jump!==D.start){const a=link('↗',url(n.jump,P[n.jump].atlas&&P[n.jump].ids.includes(k)?k:''));a.className='goto';a.title='打开独立图：'+P[n.jump].title;h.append(a)}
   if(D.start==='home'&&branch&&['loop','runtime','web','java','mq'].includes(k)&&n.rows.flat().some(a=>N[a].rows.length)){
      const on=expanded&&n.rows.flat().every(a=>!N[a].rows.length||opened.has(a));
      const more=btn(on?'收起核心':'展开核心',()=>core(k),'coreOpen');more.title='在总图展开一层内部结构';h.append(more)
   }
   if(branch){const f=btn(expanded?'−':'+',()=>toggle(k),'fold');f.title=expanded?'折叠':'原地展开';f.setAttribute('aria-expanded',expanded);h.append(f)}
   h.onclick=e=>{if(!e.target.closest('a,button'))select(k)};
   h.onkeydown=e=>{if(e.target===h&&e.key==='Enter')select(k)};
   h.onmouseenter=()=>{if(!drag){hover=k;paint()}};h.onmouseleave=()=>{if(hover===k){hover='';paint()}};
   b.append(h);row.append(b);if(inset?.owner===k)mountInset(b);
   if(expanded){const body=el('div','','children');b.append(body);layout(n.rows,body,lvl+1)}
  })
 })
}
// Tables use one schema in all diagrams. Only the displayed subset and process edges vary.
const dbRelations=Object.entries(N).flatMap(([a,n])=>(n.relations||[]).map(([x,b,y,why])=>({a,x,b,y,why})));
const associations=k=>dbRelations.flatMap(({a,x,b,y,why})=>a===k?[[x,b,y,why]]:b===k?[[y,a,x,why]]:[]);
let traced=null,neighborhood=new Set(),full=new Set(),fieldPorts=new Map();
const tableIds=()=>[...visible.keys()].filter(k=>N[k].fields);
const schemaName=k=>N[k]?.store||(k.startsWith('pf.')?'Platform':'Runtime');
function databaseLinks(host,k){
 for(const [id,m] of Object.entries(P)){
  if(m.flow&&id!==D.start&&(m.ids.includes(k)||N[k].kind==='db'&&m.ids.some(v=>N[v].fields&&N[v].jump===k)))
    host.append(link('流转 · '+m.title+' ↗',url(id,m.ids.includes(k)?k:'')))
 }
}
function relatedDetails(k){
 const refs=associations(k);
 if(!refs.length)return;
 B.append(el('h3','关联字段 · '+refs.length));
 for(const [x,b,y,reason] of refs){
  const button=btn(N[k].title+'.'+x+' ↔ '+N[b].title+'.'+y,()=>{
    if(!p.tables){location.href=url(N[k].jump,k);return}
    traceField(k,x.split('+')[0]);if(visible.has(b))centerDB(b,y.split('+')[0])
  },'jump');
  button.append(el('small',schemaName(b)+' · '+reason));B.append(button)
 }
}
function setupDB(){
 W.classList.add('dbmap',p.flow?'flowmap':'schema');
 const legend=document.querySelector('.legend');
 legend.replaceChildren();
 for(const [t,c] of (p.flow?[['函数调用','call'],['读','read'],['写','write'],['回传','event'],['关联','dep']]:[['物理外键',''],['逻辑关联','dep'],['选中字段','read']]))legend.append(el('span',t,c));
 if(p.flow?.some(e=>e[3]==='stop'))legend.append(el('span','异常','stop'));
 document.querySelector('footer small').textContent='点字段追踪关联 · 点表头查看源码';
 const deps=$('deps');deps.parentElement.lastChild.textContent=p.flow?'字段关系':'逻辑关联';deps.checked=!p.flow;
 deps.onchange=()=>refreshDB();
 $('extensions').parentElement.hidden=true;
 const tray=el('div','','traceTray');tray.id='traceTray';tray.hidden=true;V.after(tray);
 $('query').placeholder='搜索表、字段、函数与知识';
 $('all').onclick=()=>{
   const ids=tableIds(),all=ids.every(k=>full.has(k));
   full=all?new Set():new Set(ids);render();fit()
 };
 $('reset').onclick=()=>{
   traced=null;neighborhood.clear();full.clear();closePanel();deps.checked=!p.flow;
   $('query').value='';render();fit()
 };
}
function centerDB(k,name){
 const h=fieldPorts.get(k+'.'+name)||visible.get(k).firstChild,r=rect(h);
 z=Math.min(1.08,(right()-48)/r.w);fitMode=false;
 tx=right()/2-(r.x+r.w/2)*z-shift;ty=V.clientHeight*.42-(r.y+r.h/2)*z;apply()
}
function refreshDB(k){
 const anchor=visible.get(k)?.firstChild;
 const before=anchor&&rect(anchor);render();
 if(sel&&!visible.has(sel)){sel='';side.hidden=true;tx+=shift;shift=0;paint()}
 if(before&&visible.has(k)){
  const after=rect(visible.get(k).firstChild);tx+=(before.x-after.x)*z;ty+=(before.y-after.y)*z
 }
 fitMode=false;apply()
}
function toggleTable(k,rel=false){
 if(rel){
  if(neighborhood.has(k))neighborhood.delete(k);
  else neighborhood.add(k);
  traced=null
 }else if(full.has(k))full.delete(k);else full.add(k);
 refreshDB(k)
 if(!rel&&visible.has(k)){
  const r=rect(visible.get(k).firstChild);
  if(r.y*z+ty<0)ty=26-r.y*z;
  apply()
 }
}
function traceField(k,name){
 const same=traced?.k===k&&traced.name===name;
 if(!pinned&&!side.hidden){side.hidden=true;sel='';tx+=shift;shift=0}
 if(!p.ids.includes(k)&&!same&&!visible.has(k))neighborhood.add(k);
 traced=same?null:{k,name};refreshDB(k)
}
function matchTrace(r){
 return traced&&((r.a===traced.k&&r.x.split('+').includes(traced.name))||(r.b===traced.k&&r.y.split('+').includes(traced.name)))
}
function renderTrace(){
 const host=$('traceTray');host.hidden=!traced;host.replaceChildren();
 if(!traced){
  const k=[...neighborhood].at(-1);host.hidden=!k;
  if(!k)return;
  host.append(btn(N[k].title,()=>centerDB(k),'origin'),el('span','关联表 · 点击定位'));
  const close=btn('收起关联 ×',()=>toggleTable(k,true),'leave');
  const links=el('div','','traceLinks');
  for(const [b] of new Map(associations(k).map(([x,b])=>[b,true]))){
   links.append(btn(schemaName(b)+' · '+N[b].title,()=>centerDB(b)))
  }
  host.append(links,close);return
 }
 const {k,name}=traced,f=N[k].fields.find(v=>v.name===name);
 host.append(btn(N[k].title+'.'+name,()=>centerDB(k,name),'origin'),el('span',f.label+' · '+f.type));
 const related=associations(k).filter(([x])=>x.split('+').includes(name));
 if(!related.length)host.append(el('small','未定义直接关联'));
 const links=el('div','','traceLinks');host.append(links);
 for(const [x,b,y,why] of related){
   const btt=btn('↔ '+N[b].title+'.'+y,()=>centerDB(b,y.split('+')[0]));
   btt.title=x+' ↔ '+y+' · '+why;links.append(btt)
 }
 host.append(btn('退出追踪 ×',()=>{traced=null;refreshDB(k)},'leave'))
}
function tableFields(b,k,more){
 const n=N[k],expanded=full.has(k),core=p.core?.[k]?.split(' '),refs=associations(k);
 const selected=n.fields.filter(f=>expanded||(core?core.includes(f.name):f.core)||more.has(f.name));
 const fieldList=el('div','','columns');
 for(const f of selected){
  const hit=refs.find(([x])=>x.split('+').includes(f.name));
  const row=btn('',()=>traceField(k,f.name),'column'+(hit?' linked':''));
  row.dataset.field=f.name;
  row.title=f.label+' · '+f.type+(hit?' · 点击追踪关联':'');
  row.append(el('code',f.name),el('span',f.label));
  if(f.marks.length)row.append(el('b',f.marks.map(v=>v==='UNIQUE'?'UQ':v).join(' '),'mark'));
  if(f.state)row.append(el('small',f.state.split(' ').join('  ·  '),'states'));
  if(expanded)row.append(el('small',f.type,'datatype'));
  fieldPorts.set(k+'.'+f.name,row);fieldList.append(row)
 }
 b.append(fieldList);
 const keys=n.keys.filter(([t,x])=>t==='UNIQUE'||t==='PK'&&x.length>1||expanded&&t==='INDEX');
 if(keys.length){
  const foot=el('div','','constraints');
  for(const [t,x] of keys)foot.append(el('div',t+' ('+x.join(', ')+')'));
  b.append(foot)
 }
 const tools=el('div','','tableActions');
 const toggle=btn(expanded?'− 收起字段':'＋ 全部字段  '+selected.length+'/'+n.fields.length,()=>toggleTable(k),'fieldsButton');
 toggle.setAttribute('aria-expanded',expanded);tools.append(toggle);
 if(refs.length){
  const rel=btn((neighborhood.has(k)?'− 收起关联':'＋ 关联表')+'  '+new Set(refs.map(r=>r[1])).size,()=>toggleTable(k,true),'neighbors');
  rel.setAttribute('aria-expanded',neighborhood.has(k));tools.append(rel)
 }
 const a=link('表结构 ↗',url(n.jump,k));a.title='在完整数据库中查看';
 if(n.jump!==D.start)tools.append(a);
 b.append(tools)
}
function databaseLayout(){
 fieldPorts.clear();parents.clear();if(p.stack){
 for(const id of p.ids)parents.set(id,'');
 for(const [parent,ids] of Object.entries(p.sections))for(const id of ids)parents.set(id,parent);
}else index(p.rows);
 const grid=p.rows.map(row=>[...row]),cols=Math.max(...grid.map(r=>r.length));
 const showing=new Set(grid.flat()),more=new Map();
 const ensure=(k,x)=>{
  showing.add(k);
  if(!more.has(k))more.set(k,new Set());
  for(const f of x.split('+'))more.get(k).add(f)
 };
 for(const r of dbRelations){
  if(matchTrace(r)||neighborhood.has(r.a)||neighborhood.has(r.b)){
   ensure(r.a,r.x);ensure(r.b,r.y)
  }
 }
 if(traced)ensure(traced.k,traced.name);
 const add=[...showing].filter(k=>!parents.has(k));
 for(let i=0;i<add.length;i+=cols)grid.push(add.slice(i,i+cols));
 // Always attach a wire to its actual field row, including composite keys.
 if(!p.flow||$('deps').checked){
  for(const r of dbRelations)if(showing.has(r.a)&&showing.has(r.b)){ensure(r.a,r.x);ensure(r.b,r.y)}
 }
 const intro=el('div','','intro');
 intro.append(el('em',p.kind),el('b',p.title),link('返回总体架构 ↗',url('home')));
 if(p.subject)intro.append(link(P[p.subject].title+' ↗',url(p.subject)));
 const info=el('div','','dbinfo');
 info.append(el('span',p.subtitle||('共 '+p.ids.length+' 张表　·　PK 主键　FK 外键　UQ 单列唯一　·　点字段追踪，点表头查看定义与出处')));
 if(p.flow)for(const id of new Set(p.ids.filter(k=>N[k].fields).map(k=>N[k].jump))){if(p.ids.some(v=>N[v].jump===id))info.append(link(P[id].title+' ↗',url(id)))}
 else for(const [id,m] of Object.entries(P))if(m.flow&&m.ids.some(v=>p.ids.includes(v)))info.append(link(m.title+' ↗',url(id)));
 const top=el('div','','dbtop');top.append(intro,info);C.append(top);
 C.style.width=(cols*448+(cols-1)*176)+'px';
 grid.forEach((keys,i)=>{
  const row=el('div','','row dbrow');row.style.gridTemplateColumns='repeat('+cols+',448px)';
  if(i===p.rows.length)row.classList.add('extraRow');
  C.append(row);
  keys.forEach((k,j)=>{
   const n=N[k],step=p.steps?.[k];
   const box=el('section','','box '+(step?'process':'table')+(!p.ids.includes(k)?' referenced':'')+(k==='cmdQ'||k==='evtQ'?' broker':''));
   box.dataset.id=k;visible.set(k,box);rows.set(k,{i,j,row});parents.set(k,'');
   const h=el('div','','head');h.tabIndex=0;h.setAttribute('role','button');h.onclick=()=>select(k);
   h.onkeydown=e=>{if(e.key==='Enter')select(k)};
   box.onmousemove=()=>{if(!drag&&hover!==k){hover=k;paint()}};box.onmouseleave=()=>{if(hover===k){hover='';paint()}};
   if(step){
    h.append(el('b',step[0]),el('strong',step[1]),el('span',step[2]));
   }else{
    h.append(el('strong',n.title),el('span',n.note));
    const topButton=btn(full.has(k)?'−':'+',e=>{e.stopPropagation();toggleTable(k)},'topFold');
    topButton.title=full.has(k)?'收起字段':'显示完整字段';
    topButton.setAttribute('aria-label',topButton.title);h.append(topButton);
    h.onkeydown=e=>{if(e.target===h&&e.key==='Enter')select(k)};
   }
   const badge=p.tx?.[k]||(!step&&p.flow?schemaName(k):'');
   if(badge&&!step)h.insertBefore(el('small',badge),h.lastChild);
   if(step&&badge)h.firstChild.append(el('small',badge));
   box.append(h);row.append(box);
   if(!step)tableFields(box,k,more.get(k)||new Set())
  })
 });
 $('all').textContent=tableIds().every(k=>full.has(k))?'收起字段':'全部展开';
 renderTrace();apply();paint()
}

// Orthogonal routing. The 176 px column gutters and 122 px row gutters are reserved for edges.
function databasePaint(){
 const svg=$('wires'),active=traced?.k||hover||sel,near=new Set(),hilite=new Set(),parts=[],captions=[];
 const positions=new Map(),rails=new Map(),rowBoxes=new Map();
 const measure=k=>{if(!positions.has(k))positions.set(k,rect(visible.get(k)));return positions.get(k)};
 const rr=i=>{if(!rowBoxes.has(i))rowBoxes.set(i,rect(rows.get(i).row));return rowBoxes.get(i)};
 const lane=(key,cap=6)=>{const n=rails.get(key)||0;rails.set(key,n+1);return n%cap};
 const palette={...colors,fk:'#496076',tracked:'#008675'};
 const defs=Object.entries(palette).map(([k,c])=>'<marker id="arrow'+k+'" viewBox="0 0 10 10" markerWidth="5" markerHeight="5" refX="9" refY="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="'+c+'"/></marker>').join('');
 const line=(a,b,pts,kind,focus,label,arrow=true)=>{
  if(focus){near.add(a);near.add(b)}
  const color=palette[kind],opacity=active&&!focus?.12:kind==='dep'&&!focus?.7:1;
  const path='<path data-a="'+a+'" data-b="'+b+'" stroke="'+color+'" stroke-width="'+(focus?3.5:arrow?2.8:1.9)+'" opacity="'+opacity+'" fill="none" '+(['dep','event'].includes(kind)?'stroke-dasharray="7 5" ':'')+(arrow?'marker-end="url(#arrow'+kind+')" ':'')+'d="M'+pts.map(q=>q.join(' ')).join(' L')+'"><title>'+label+'</title></path>';
  if(focus)parts.push(path);else parts.unshift(path);
  if(!arrow)for(const pt of [pts[0],pts.at(-1)])parts.push('<circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="'+(focus?4:3)+'" fill="'+color+'" opacity="'+opacity+'"/>')
 };
 function field(k,x){
  const pt=fieldPorts.get(k+'.'+x);
  if(!pt)return null;
  const r=rect(pt);return r.y+r.h/2
 }
 for(const r of dbRelations){
  const {a,b,x,y,why}=r;
  if(!visible.has(a)||!visible.has(b))continue;
  const focus=traced?matchTrace(r):a===active||b===active;
  const explicit=neighborhood.has(a)||neighborhood.has(b);
  if(!explicit&&!matchTrace(r)&&!$('deps').checked&&(p.flow||why!=='FK'))continue;
  const A=measure(a),B=measure(b),ra=rows.get(a),rb=rows.get(b);
  const same=ra.i===rb.i,d=ra.j<rb.j?1:-1;
  const left=ra.j===rb.j?(ra.j===0?-1:1):d,rightDir=ra.j===rb.j?left:-d;
  const x1=left>0?A.x+A.w:A.x,x2=rightDir>0?B.x+B.w:B.x;
  x.split('+').forEach((f,i)=>{
   const g=y.split('+')[i],u=field(a,f),v=field(b,g);
   if(u===null||v===null)return;
   if(focus||!active&&explicit){hilite.add(a+'.'+f);hilite.add(b+'.'+g)}
   let pts;
   const channel=(j,dir)=>dir*(20+9*lane('c'+j+':'+dir));
   if(same&&Math.abs(ra.j-rb.j)===1||ra.j===rb.j){
    const mid=ra.j===rb.j?x1+channel(ra.j,left):(x1+x2)/2+10*(lane('m'+ra.i+Math.min(ra.j,rb.j))-2);
    pts=[[x1,u],[mid,u],[mid,v],[x2,v]]
   }else{
    const top=ra.i<=rb.i?a:b,box=rr(top);
    const mid=box.y+box.h+22+10*lane('r'+rows.get(top).i,8);
    const h1=x1+channel(ra.j,left),h2=x2+channel(rb.j,rightDir);
    pts=[[x1,u],[h1,u],[h1,mid],[h2,mid],[h2,v],[x2,v]]
   }
   line(a,b,pts,focus?'tracked':why==='FK'?'fk':'dep',focus,f+' ↔ '+g+' · '+why,false)
  })
 }
 for(const [a,b,label,kind] of p.flow||[]){
  const A=measure(a),B=measure(b),ra=rows.get(a),rb=rows.get(b);
  const two=p.flow.some(e=>e[0]===b&&e[1]===a),focus=!traced&&(active===a||active===b);
  let pts,lx,ly;
  if(ra.i===rb.i){
   const forward=ra.j<rb.j,x1=forward?A.x+A.w:A.x,x2=forward?B.x:B.x+B.w;
   const mid=(x1+x2)/2,h=Math.min(A.y+A.h,B.y+B.h),t=Math.max(A.y,B.y);
   const y=(h+t)/2+(two?(forward?-30:30):0);
   pts=[[x1,y],[x2,y]];lx=mid;ly=y-11
  }else{
   const down=ra.i<rb.i,top=rr(down?a:b);
   const offset=two?(down?-81:81):0,fan=Math.sign(rb.j-ra.j)*104,x1=A.x+A.w/2+offset+fan,x2=B.x+B.w/2+offset-fan;
   const y1=down?A.y+A.h:A.y,y2=down?B.y:B.y+B.h;
   const mid=top.y+top.h+(x1===x2?61:x1<x2?38:86);
   pts=[[x1,y1],[x1,mid],[x2,mid],[x2,y2]];
   lx=(x1+x2)/2;ly=mid+(x1===x2?5:-9)
  }
  line(a,b,pts,kind,focus,label);
  captions.push('<text x="'+lx+'" y="'+ly+'" fill="'+palette[kind]+'" opacity="'+(active&&!focus?.32:1)+'">'+label+'</text>')
 }
 svg.setAttribute('width',W.offsetWidth);svg.setAttribute('height',W.offsetHeight);
 svg.innerHTML='<defs>'+defs+'</defs>'+parts.join('')+captions.join('');
 for(const [key,e] of fieldPorts)e.classList.toggle('lit',hilite.has(key)||key===traced?.k+'.'+traced?.name);
 for(const [k,b] of visible){
  b.classList.toggle('dim',!!active&&active!==k&&!near.has(k));b.classList.toggle('chosen',active===k);
  b.classList.toggle('peer',near.has(k)&&active!==k)
 }
}

// Execution maps share the graph's search, coordinates, inspector and knowledge panel.
function mechanismLinks(host,k){
 for(const [id,m] of Object.entries(P)){
  if(!m.mechanism||id===D.start||id===N[k].jump)continue;
  if(m.ids.includes(k)||m.tablesUsed.includes(k)){
   host.append(link(m.title+' ↗',url(id,m.ids.includes(k)?k:'')))
  }
 }
}
function setupMechanism(){
 W.classList.add('mechanism');
 $('deps').parentElement.hidden=true;
 const l=document.querySelector('.legend');l.replaceChildren();
 for(const [label,c] of [['执行',''],['交接','call'],['等待 / 条件','hold'],['正常','read'],['写入','write'],['异常','stop'],['事件','event']]){
  l.append(el('span',label,c))
 }
 if(D.principles){
  l.replaceChildren(...[['关系',''],['交接','call'],['条件','hold'],['可用','read'],['停止','stop'],['返回','event']].map(([t,c])=>el('span',t,c)));
  document.querySelector('footer small').textContent='点选节点查看原理与关联知识'
 }
 if(p.paths.some(e=>e[3]==='dep'))l.append(el('span','依赖','dep'));
 if(!D.principles)document.querySelector('footer small').textContent='＋ 原地展开　点节点查看源码与知识';
}
function mechanismLayout(){
 C.style.width=p.width+'px';
 const top=el('div','','mechanismTop'),intro=el('div','','intro');
 intro.append(el('em',p.kind),el('b',p.title));
 const parent=p.parentMap||'reliable';
 if(D.start!==parent&&parent!=='service')intro.append(link(P[parent].title+' ↗',url(parent)));
 if(D.principles){
  for(const [id,m] of Object.entries(P))if(m.parentMap===id&&id!==parent)intro.append(link(m.kind+' ↗',url(id)));
  intro.append(link('个人技术知识库 ↗',kb(p.topic)));
  if(p.partner)intro.append(link('对照工程实现 ↗',p.partner))
 }else intro.append(link('Python Agent 执行服务 ↗',url('service')),link('总体架构 ↗',url('home')));
 if(!D.principles&&p.partner)intro.append(link('通用原理 ↗',p.partner));
 top.append(intro,el('div',p.lead,'mechLead'));
 C.append(top);
 if(p.experiment){C.classList.add('perfCanvas');drawExperiment(C,p.experiment)}
 for(const [i,ids] of p.rows.entries()){
  const row=el('div','','row mechanismRow');C.append(row);
  if(p.boundary){
   C.classList.add('boundary');
   const [title,zone,question,proof]=p.boundary.headers[i],band=el('section','','secBand'),head=el('div','','secHeading');
   head.append(el('b',String(i+1).padStart(2,'0')+'   '+title),el('span',zone),el('small',question));
   C.append(band);band.append(head,row,el('div',proof,'secProof'))
  }
  row.style.gridTemplateColumns='repeat('+ids.length+',minmax(0,1fr))';
  if(ids.length===1)row.classList.add('single');
  ids.forEach((k,j)=>{
   const n=N[k],[title,code]=p.captions?.[k]||[n.title,n.note],style=p.styles[k]||'flow';
   const box=el('section','','box mechanismCard tone-'+style+(n.ext?' extend':'')+(n.state?' runState':''));
   box.dataset.id=k;visible.set(k,box);rows.set(k,{row,i,j});
   if(p.boundary)box.append(el('div',p.boundary.roles[j],'secRole'));
   const h=el('div','','head'),titleBar=el('div','','titleBar');
   h.tabIndex=0;h.setAttribute('role','button');h.title='查看详情 · '+title;
   titleBar.append(el('strong',n.state?n.state:title));
   if(n.state)titleBar.append(el('span',title,'stateName'));
   const dest=p.jumps?.[k]||n.jump;
   if(dest&&dest!==D.start){
    const a=link('↗',url(dest,p.jumpFocus?.[k]||(P[dest].atlas&&P[dest].ids.includes(k)?k:'')));a.className='goto';a.title='打开独立图 · '+P[dest].title;
    a.setAttribute('aria-label',a.title);titleBar.append(a)
   }
   const f=btn(opened.has(k)?'−':'+',()=>toggle(k),'fold');
   f.setAttribute('aria-expanded',opened.has(k));f.title=opened.has(k)?'收起执行细节':'原地展开执行细节';
   f.setAttribute('aria-label',f.title);titleBar.append(f);
   h.append(titleBar);
   if(!n.state)h.append(el('code',code));
   h.append(el('span',p.briefs?.[k]||n.brief||n.body[0],'mechBrief'));
   h.onclick=e=>{if(!e.target.closest('button,a'))select(k)};
   h.onkeydown=e=>{if(e.key==='Enter'&&e.target===h)select(k)};
   if(n.evalBars){
      for(const [name,rate] of n.evalBars){
        const row=el('div','','evRate'),meter=el('meter');meter.min=0;meter.max=1;meter.value=rate;
        meter.setAttribute('aria-label',name+'通过率');row.style.cssText='display:flex;align-items:center;gap:10px;font-size:15px;margin-top:7px;font-variant-numeric:tabular-nums';
        meter.style.cssText='min-width:0;flex:1;height:19px';row.append(el('b',name),meter,el('b',(rate*100).toFixed(1)+'%'));h.append(row)
      }
   }
   box.append(h);
   if(opened.has(k)){
    const more=el('div','','mechMore');
    for(const text of n.body)if(text!==h.lastChild.textContent)more.append(el('p',text));
    objectDetails(more,k);if(n.ext)more.append(el('div','扩展 · '+n.ext,'extensionNote'));
    const meta=el('div','','mechSource');
    const files=n.src.filter(f=>!f.includes('/tests/')&&!f.includes('/test/')&&!f.startsWith('docs/'));
    meta.append(el('span',files.slice(0,3).map(f=>f.split('/').at(-1)).join('  ·  ')));
    if(D.principles)more.append(btn('阅读关联知识 →',()=>{select(k);knowledge()}));
    else more.append(meta,btn('源码、测试与关联知识 →',()=>select(k)));
    box.append(more)
   }
   box.onmouseenter=()=>{if(!drag){hover=k;paint()}};
   box.onmouseleave=()=>{if(hover===k){hover='';paint()}};
   row.append(box)
  })
 }
 const bottom=el('div','','mechFoot');bottom.append(el('div',p.foot));
 const nav=el('div','','mechLinks');nav.append(el('b','关联图'));
 for(const id of p.related)nav.append(link(P[id].title+' ↗',url(id)));
 const tables=el('div','','mechLinks');tables.append(el('b','运行数据'));
 for(const k of p.tablesUsed)tables.append(link((N[k].store?N[k].store+' · ':(k.startsWith('db.')?'runtime.':'platform.'))+N[k].title+' ↗',url(N[k].jump,k)));
 bottom.append(nav);
 if(p.costBack?.length){
   const links=el('div','','mechLinks');links.append(el('b','成本治理'));
   for(const [page,title] of p.costBack){const a=link(title+' ↗',url(page));a.className='costBack';links.append(a)}
   bottom.append(links)
 }
 if(p.experimentBack?.length){
   const links=el('div','','mechLinks');links.append(el('b','性能实验'));
   for(const [page,key,title] of p.experimentBack){const a=link(title+' ↗',url(page));a.className='experimentBack';links.append(a)}
   bottom.append(links)
 }
 if(p.securityBack?.length){
   const links=el('div','','mechLinks');links.append(el('b','安全治理'));
   for(const [page,key,title] of p.securityBack){const a=link(title+' ↗',url(page,key));a.className='securityBack';links.append(a)}
   bottom.append(links)
 }
 if(p.opsBack?.length){
   const links=el('div','','mechLinks');links.append(el('b','运行排查'));
   for(const [page,key,title] of p.opsBack){const a=link(title+' ↗',url(page,key));a.className='opsBack';links.append(a)}
   bottom.append(links)
 }
 if(p.testBack?.length){
   const links=el('div','','mechLinks');links.append(el('b','对应测试'));
   for(const [page,key,title] of p.testBack){const a=link(title+' ↗',url(page,key));a.className='testBack';links.append(a)}
   bottom.append(links)
 }
 if(p.tablesUsed.length)bottom.append(tables);C.append(bottom);
 $('all').textContent=p.ids.every(k=>opened.has(k))?'全部折叠':'全部展开';
 apply();paint()
}

function mechanismPaint(){
 const svg=$('wires'),active=hover||sel,adj=new Set(),boxes=new Map(),paths=[],labels=[];
 const palette={...colors,hold:'#b2711e'};
 for(const [k,e] of visible)boxes.set(k,rect(e));
 const defs=Object.entries(palette).map(([k,c])=>'<marker id="ma-'+k+'" viewBox="0 0 10 10" markerWidth="5" markerHeight="5" refX="9" refY="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="'+c+'"/></marker>').join('');
 const midX=k=>boxes.get(k).x+boxes.get(k).w/2;
 // Fan-out points follow the horizontal ordering of peers. Opposite directions use separate ports.
 function portX(k,other,idx){
  const above=rows.get(other).i<rows.get(k).i;
  const peers=[];
  edges.forEach(([a,b],i)=>{
    if(k!==a&&k!==b||['right','bottom'].includes(edges[i][5]))return;
    const dest=k===a?b:a;
    if(rows.get(dest).i===rows.get(k).i||(rows.get(dest).i<rows.get(k).i)!==above)return;
    peers.push({x:midX(dest),i})
  });
  peers.sort((a,b)=>a.x-b.x||a.i-b.i);
  if(peers.length===1&&Math.abs(midX(k)-midX(other))>200){
   return midX(k)+Math.sign(midX(other)-midX(k))*Math.min(72,boxes.get(k).w*.18)
  }
  if(p.parentMap&&peers.length>1&&peers.some(t=>t.x===midX(k))&&new Set(peers.map(t=>t.x)).size===peers.length){
   // 中轴路径保持垂直，其余路径从左右独立端口进出。
   const dir=Math.sign(midX(other)-midX(k));
   const rank=peers.filter(t=>Math.sign(t.x-midX(k))===dir&&Math.abs(t.x-midX(k))<=Math.abs(midX(other)-midX(k))).length;
   return midX(k)+dir*Math.min(80,(boxes.get(k).w-80)/(2*(peers.length-1)))*rank
  }
  const slot=peers.findIndex(x=>x.i===idx);
  return midX(k)+(slot-(peers.length-1)/2)*Math.min(96,(boxes.get(k).w-80)/Math.max(1,peers.length-1))
 }
 for(const [idx,[a,b,t,kind,_,channel]] of edges.entries()){
  const A=boxes.get(a),B=boxes.get(b),ra=rows.get(a),rb=rows.get(b),color=palette[kind];
  const focus=active===a||active===b||!!(p.boundary&&active&&N[a].band===N[active]?.band);
  if(focus){adj.add(a);adj.add(b)}
  const dim=active&&!focus;
  let pts,lx,ly;
  // 外侧回路：根据实测行边界绕开中间卡片，展开后仍保留独立通道。
  if(channel==='right'){
   const x=A.x+A.w,u=B.x+B.w,y=A.y+A.h/2,v=B.y+B.h/2,r=W.offsetWidth-18;
   pts=[[x,y],[r,y],[r,v],[u,v]];lx=r;ly=(y+v)/2
  }else if(channel==='bottom'){
   const x=midX(a),u=midX(b),r=rect(ra.row),y=r.y+r.h+24;
   pts=[[x,A.y+A.h],[x,y],[u,y],[u,B.y+B.h]];lx=(x+u)/2;ly=y
  }else if(ra.i===rb.i){
   const fwd=ra.j<rb.j,x=fwd?A.x+A.w:A.x,u=fwd?B.x:B.x+B.w;
   const reverse=edges.some(e=>e[0]===b&&e[1]===a);
   const y=A.y+A.h/2+(reverse?(fwd?-22:22):0);pts=[[x,y],[u,y]];lx=(x+u)/2;ly=y
  }else{
   const down=ra.i<rb.i,top=rect((down?ra:rb).row),next=rect((down?rb:ra).row);
   const x=portX(a,b,idx),u=portX(b,a,idx),y=down?A.y+A.h:A.y,v=down?B.y:B.y+B.h;
   const rev=edges.some(e=>e[0]===b&&e[1]===a);
   const gap=next.y-top.y-top.h;
   let fraction=rev?(down?.27:.73):channel==='below'?.8:.5;
   if(!rev&&Math.abs(x-u)>730)fraction=.8;
   if(!rev&&Math.abs(x-u)>135&&Math.abs(x-u)<730)fraction=.36;
   // Long fan-out lines run closer to the source than the inner branches.
   if(rb.row.children.length===4)fraction=(rb.j===0||rb.j===3)?.26:.72;
   if(channel==='lower')fraction=.72;
   if(channel==='upper')fraction=.28;
   const rail=top.y+top.h+gap*fraction;
   pts=[[x,y],[x,rail],[u,rail],[u,v]];
   lx=(x+u)/2;ly=rail;
   if(channel==='below')lx=x+(u-x)*.67
  }
  const opacity=dim?.16:1;
  paths.push('<path data-a="'+a+'" data-b="'+b+'" d="M'+pts.map(q=>q.join(' ')).join(' L')+'" fill="none" stroke="'+color+'" opacity="'+opacity+'" stroke-width="'+(focus?3.8:2.6)+'" '+(['event','dep'].includes(kind)?'stroke-dasharray="7 5" ':'')+'marker-end="url(#ma-'+kind+')"/>');
  const label=el('span',t).innerHTML;
  if(channel==='right'){
   labels.push('<text transform="translate('+lx+' '+ly+') rotate(90)" x="0" y="6" fill="'+color+'" opacity="'+(dim?.36:1)+'">'+label+'</text>');continue
  }
  labels.push('<text x="'+lx+'" y="'+(ly+6)+'" fill="'+color+'" opacity="'+(dim?.36:1)+'">'+label+'</text>')
 }
 svg.setAttribute('width',W.offsetWidth);svg.setAttribute('height',W.offsetHeight);
 svg.innerHTML='<defs>'+defs+'</defs>'+paths.join('')+labels.join('');
 for(const [k,b] of visible){
   b.classList.toggle('muted',!!active&&active!==k&&!adj.has(k));b.classList.toggle('chosen',k===active);
   b.classList.toggle('peer',k!==active&&adj.has(k))
 }
}

// 策略表沿用工具 ID 和通用详情，不复制工具定义或调用流程。
function policyLinks(host,k){
 const rule=N[k].rule;
 if(rule){
  if(!p.policy)host.append(link('策略表定位 ↗',url('policy',k)));
  host.append(link('权限决策 ↗',url('auth')));
  if(rule.method)host.append(link('写入与核实 ↗',url('writeMethods',rule.method)));
  else host.append(link('只读保护 ↗',url('readGuard')));
 }
 if(k==='runtime.policy')host.append(link('工具策略表 ↗',url('policy')));
 for(const id of P.policy.ids){
  if(N[id].rule.method===k)host.append(link(N[id].title+' ↗',url('policy',id)))
 }
}
function setupPolicy(){
 $('deps').parentElement.hidden=$('extensions').parentElement.hidden=true;
 const l=document.querySelector('.legend');
 l.replaceChildren(el('span','只读','read'),el('span','写入','write'),el('span','需确认','hold'));
 document.querySelector('footer small').textContent='点工具查看源码和执行路径　＋ 展开约束';
}
function policyLayout(){
 C.style.width=p.width+'px';
 const top=el('div','','policyTop'),intro=el('div','','intro');
 intro.append(el('em','权限治理'),el('b',p.title+' · '+p.ids.length+' 项'),link('ToolRuntime ↗',url('runtimeOverview')),link('权限决策 ↗',url('auth')),link('工作空间配置 ↗',url('authDB')),link('写入与核实 ↗',url('writeMethods')),link('工具与插件 ↗',url('tools')));
 top.append(intro,el('div','Ask / Auto 为基础动作。收紧列表示该工具被列入 force_ask 时的变化，并非当前工作空间配置。● 表示平台常驻；实际可用性还取决于装配与授权。','mechLead'));
 C.append(top);
 for(const [page,key,title] of p.testBack||[]){
       const a=link('测试 · '+title+' ↗',url(page,key));a.className='testBack';intro.append(a)
    }
    const grid=el('div','','policyGrid');C.append(grid);
 const [reads,...writes]=p.tiers,mid=Math.ceil(reads.ids.length/2);
 const blocks=[{...reads,ids:reads.ids.slice(0,mid)},{...reads,ids:reads.ids.slice(mid)},...writes];
 for(const [i,{label,ids}] of blocks.entries()){
  if(!ids.length)continue;
  const read=label==='只读',group=el('section','','policyGroup '+(read?'read':'write'));
  const cap=el('div','','policyCaption'),dest=read?'readGuard':'writeGate';
  cap.append(el('b',label+(read?' · '+(i===0?'上':'下'):'')+'　'+ids.length+' 项'),link(P[dest].title+' ↗',url(dest)));
  const header=el('div','','policyCols policyHeader');
  for(const name of ['工具名','所属插件','Ask','Auto','收紧','执行限制',''])header.append(el('span',name));
  group.append(cap,header);grid.append(group);
  for(const [j,k] of ids.entries()){
   const n=N[k],r=n.rule,box=el('section','','policyItem'),head=el('div','','head policyCols');
   visible.set(k,box);box.dataset.id=k;rows.set(k,{row:group,i,j});
   head.tabIndex=0;head.setAttribute('role','button');head.title=r.title+' · '+r.impl;
   const tight=!read&&[r.ask,r.auto].includes('allow');
   const name=el('code',n.title);if(r.fixed)name.append(el('i','●'));
   head.append(name,el('span',r.plugin));
   for(const action of [r.ask,r.auto])head.append(el('code',action,action));
   const guard=read?(r.limit?'上限 '+r.limit+' 次':r.repeatable?'重复豁免':'同参保护'):(r.precheck?'有预检':'无预检');
   head.append(el('span',tight?'需确认':'不变',tight?'confirm':''),el('span',guard));
   const f=btn(opened.has(k)?'−':'+',()=>toggle(k),'fold');
   f.setAttribute('aria-expanded',opened.has(k));f.setAttribute('aria-label','执行限制 · '+n.title);
   head.append(f);box.append(head);
   head.onclick=e=>{if(!e.target.closest('button'))select(k)};
   head.onkeydown=e=>{if(e.key==='Enter'&&e.target===head)select(k)};
   if(opened.has(k)){
    const more=el('div','','policyInfo');
    more.append(el('b',r.title+' · '+r.impl),el('div',n.body.find(t=>t.startsWith('执行约束'))));
    if(r.method)more.append(link(N[r.method].title+' ↗',url('writeMethods',r.method)));
    else more.append(link('检查次数与重试 ↗',url('readGuard',r.limit?'rd.limit':'rd.same')));
    box.append(more)
   }
   group.append(box)
  }
 }
 C.append(el('div','只读默认同参成功 3 次后拦截；总次数按运行另计。预检指可选的 precheck 钩子，不含工具内部复核。类别指策略权限，不由 HTTP 方法或是否生成文件推断。','mechLead'));
 $('all').textContent=p.ids.every(k=>opened.has(k))?'全部折叠':'全部展开';
 apply();paint()
}
function policyPaint(){
 for(const [k,b] of visible)b.classList.toggle('chosen',sel===k)
}
// Relation maps index complete paths, not a Cartesian product of group members.
let atlasAnchor='';
function atlasLinks(host,k){
 if(p.atlas){
  const dest=['service','home'].find(id=>P[id].ids.includes(k));
  if(dest&&!N[k].tool&&!N[k].fields&&dest!==N[k].jump)host.append(link('工程位置 · '+P[dest].title+' ↗',url(dest,k)))
 }
 const n=N[k];
 for(const [id,m] of Object.entries(P)){
  if(!m.atlas||id===D.start||id===n.jump||!m.ids.includes(k))continue;
  host.append(link(m.title+' ↗',url(id,k)))
 }
 if(n.tool&&D.start!=='tools')host.append(link('工具目录定位 ↗',url('tools',k)));
 if(k==='tools'||k==='register'||k==='ab.tools'||k==='ab.sources'){
  for(const id of ['ability','sourceLinks','skillLinks','techLinks','extensionMap']){
   if(id!==D.start&&id!==n.jump)host.append(link(P[id].title+' ↗',url(id)))
  }
 }
}
function setupAtlas(){
 $('deps').parentElement.hidden=$('extensions').parentElement.hidden=true;
 W.classList.add('atlas');
 const l=document.querySelector('.legend');
 const legend={
  pluginMembers:[['插件归属','dep'],['只读','read'],['写入','write'],['混合','flow']],
  sourceLinks:[['归属 / 混合','flow'],['读','read'],['写','write'],['调用','call'],['条件 / 替代','dep']],
  skillLinks:[['声明依赖','dep'],['混合','flow'],['常驻项','read'],['可停用项','call']],
  techLinks:[['技术关联','dep'],['高亮关联节点','read']]
 };
 l.replaceChildren(...legend[D.start].map(([t,c])=>el('span',t,c)));
 document.querySelector('footer small').textContent='悬停追踪关系　点节点固定查看　＋ 展开';
}
function atlasLayout(){
 C.style.width=p.width+'px';
 const top=el('div','','atlasTop'),intro=el('div','','intro');
 intro.append(el('em','工具与插件体系'),el('b',p.title));
 const short={servicePorts:'内部接口',sourceHttp:'HTTP 适配',mcpAdapter:'MCP',toolSets:'集合变化',pluginMembers:'插件组成',ability:'能力总览',skillMap:'技能加载',pluginMap:'插件管理',tools:'工具目录',sourceLinks:'信息源',techLinks:'技术依赖',skillLinks:'技能依赖',extensionMap:'扩展指南',policy:'策略表'};
 for(const id of p.related){
  const a=link((short[id]||P[id].title)+' ↗',url(id));a.title=P[id].title;intro.append(a)
 }
 top.append(intro,el('div',p.lead,'mechLead'));
 const focus=el('div','','atlasFocus');focus.id='atlasFocus';top.append(focus);C.append(top);
 const grid=el('div','','atlasGrid');C.append(grid);
 for(const [i,[name,ids]] of p.columns.entries()){
  const col=el('div','','atlasColumn'),cap=el('div','','atlasTitle');
  cap.append(el('strong',name),el('span',ids.length+' 项'));col.append(cap);
  function card(k,depth){
   const n=N[k],branch=n.rows.length>0,expanded=branch&&opened.has(k);
   const item=el('section','','atlasItem'+(depth?' sub':'')+(n.tool?' tool '+n.kind:''));
   visible.set(k,item);item.dataset.id=k;rows.set(k,{row:col,i});
   const h=el('div','','head'),copy=el('div','','copy');
   const [title,note]=p.captions[k]||[n.title,n.note];
   h.setAttribute('role','button');h.tabIndex=0;
   h.title=title+' · '+note;
   const icon=el('span','','atlasMark');
   if(n.tool||n.fields)icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">'+shape[n.tool?'tool':'db']+'</svg>';
   else icon.textContent=depth?'›':'◆';
   copy.append(el('strong',title));
   if(note)copy.append(el('small',note));
   h.append(icon,copy);
   if(k.startsWith('tech.')){
    const b=btn('知识',()=>{select(k);knowledge()},'openNotes');b.title='按知识领域阅读关联条目';h.append(b)
   }
   if(branch){
    const b=btn(expanded?'−':'+',()=>{if(!sel)atlasAnchor=k;toggle(k)},'fold');
    b.setAttribute('aria-expanded',expanded);b.setAttribute('aria-label',(expanded?'收起':'展开')+title);h.append(b)
   }
   h.onclick=e=>{if(!e.target.closest('button'))select(k)};
   h.onkeydown=e=>{if(e.key==='Enter'&&e.target===h)select(k)};
   // 嵌入图首次布局可能把节点移到静止指针下。只有实际移动才切换预览。
   h.onmousemove=()=>{if(!drag&&hover!==k){hover=k;paint()}};
   h.onmouseleave=()=>{if(k===hover){hover='';paint()}};
   item.append(h);col.append(item);
   if(expanded)for(const child of n.rows.flat())card(child,true)
  }
  for(const k of ids)card(k,false);
  grid.append(col)
 }
 $('all').textContent=p.ids.every(k=>!N[k].rows.length||opened.has(k))?'全部折叠':'全部展开';
 apply();paint()
}
function atlasMatches(k){
 return p.pathsData.filter(row=>row.slice(0,3).some(id=>id&&(id===k||parents.get(id)===k)))
}
function atlasDetails(k){
 const matches=atlasMatches(k);
 for(const [i,[name]] of p.columns.entries()){
  if(i===rows.get(k)?.i)continue;
  const items=new Map();
  for(const r of matches){
   const id=r[i];if(!id)continue;
   if(!items.has(id))items.set(id,new Set());
   if(D.start==='sourceLinks'&&(i===2||rows.get(k)?.i===2))items.get(id).add(r[4]);
   if(D.start==='pluginMembers'&&i===1)items.get(id).add(r[4]);
   if(D.start==='skillLinks'&&(i===2||rows.get(k)?.i===2))items.get(id).add(r[4])
  }
  B.append(el('h3',name+' · '+items.size));
  if(!items.size)B.append(el('p','没有随附技能声明这项依赖。'));
  for(const [id,tags] of items){
   const n=N[id],title=p.captions[id]?.[0]||n.title,owner=parents.get(id);
   const b=btn(title,()=>go(id),'jump');
   b.append(el('small',[owner?N[owner].title:'',n.note,...tags].filter(Boolean).join(' · ')));
   B.append(b)
  }
 }
}
function atlasPaint(){
 const active=hover||sel||atlasAnchor||p.focus,paths=atlasMatches(active),lit=new Set([active]),lines=new Map(),svg=$('wires');
 const hints=new Set();
 for(const path of paths){
  const ids=path.slice(0,3);
  for(const k of ids)if(k){
   for(const id of chain(k))lit.add(id);
   if(N[k].tool)hints.add(k)
  }
  for(let i=0;i<2;i++){
   const a=target(ids[i]),b=target(ids[i+1]);if(!a||!b)continue;
   const key=a+'>'+b;
   let tone=i===0?(D.start==='sourceLinks'?'flow':'dep'):path[3];
   let dashed=tone==='dep'||i===1&&/条件|替代/.test(path[4]);
   const old=lines.get(key);
   if(old){if(old.tone!==tone)tone='flow';dashed=dashed&&old.dashed}
   lines.set(key,{a,b,tone,dashed});
  }
 }
 const status=$('atlasFocus');
 status.replaceChildren(el('b',hover?'正在查看':sel?'已选节点':atlasAnchor?'当前分组':'初始定位'),el('strong',p.captions[active]?.[0]||N[active].title),
  el('span',hints.size+' 项关联工具'),el('span','仅显示当前关系　·　展开分组查看明细'));
 for(const [k,item] of visible){
   item.classList.toggle('chosen',k===active);
   item.classList.toggle('peer',k!==active&&lit.has(k))
 }
 const parts=[],bounds=new Map();
 const measure=k=>{if(!bounds.has(k))bounds.set(k,rect(visible.get(k)));return bounds.get(k)};
 for(const {a,b,tone,dashed} of lines.values()){
   const u=measure(a),v=measure(b),x=u.x+u.w,y=u.y+u.h/2,t=v.x,z=v.y+v.h/2,gap=(t-x)*.47,c=tone==='dep'?'#557584':colors[tone];
   parts.push('<path data-a="'+a+'" data-b="'+b+'" stroke="'+c+'" stroke-width="2.4" fill="none" opacity=".8" '+(dashed?'stroke-dasharray="7 5" ':'')+'d="M'+x+' '+y+' C'+(x+gap)+' '+y+' '+(t-gap)+' '+z+' '+t+' '+z+'"/>');
   for(const [cx,cy] of [[x,y],[t,z]])parts.push('<circle cx="'+cx+'" cy="'+cy+'" r="3.6" fill="'+c+'"/>')
 }
 svg.setAttribute('width',W.offsetWidth);svg.setAttribute('height',W.offsetHeight);svg.innerHTML=parts.join('')
}

function render(){
 visible.clear();rows.clear();hover='';C.replaceChildren();W.classList.toggle('diagram',!!p.diagram);
 if(p.atlas)return atlasLayout();
 if(p.policy)return policyLayout();
 if(p.tables)return databaseLayout();
 if(p.stack)return stackLayout();if(p.mechanism)return mechanismLayout();
 C.style.width=Math.max(p.width,...p.rows.map(r=>r.reduce((w,k)=>w+minWidth(k),0)+(r.length-1)*(p.diagram?75:32)))+'px';
 const intro=el('div','','intro');intro.append(el('em',p.kind),el('b',p.title));
 if(D.start==='home')intro.append(el('span','异步任务走命令队列，短问答走 HTTP；虚线回传运行事件。'),link('外围执行环境 ↗',url('entry')),link('跨系统协同 ↗',url('coMain')),link('Python Agent 执行服务 ↗',url('service')),link('可靠执行体系 ↗',url('reliable')));
 else{if(['service','webPage','javaPage','mqPage'].includes(D.start))intro.append(link('外围执行环境 ↗',url('entry')));if(D.start==='tools')intro.append(link('工具与插件体系 ↗',url('ability')),link('插件组成 ↗',url('pluginMembers')),link('信息源依赖 ↗',url('sourceLinks')),link('技术能力 ↗',url('techLinks')),link('技能依赖 ↗',url('skillLinks')));if(D.start==='service')intro.append(link('AgentLoop ↗',url('loopOverview')),link('Context Engineering ↗',url('contextMap')),link('ToolRuntime ↗',url('runtimeOverview')),link('工具与插件 ↗',url('ability')),link('可靠执行体系 ↗',url('reliable')));intro.append(link('返回总体架构 ↗',url('home')))}
 if(D.start==='home'&&D.integration)intro.append(link('覆盖清单 ↗','工程覆盖清单.html'));C.append(intro);layout(p.rows,C);apply();paint();
 $('all').textContent=p.ids.every(k=>!N[k].rows.length||opened.has(k))?'全部折叠':'全部展开'
}
function toggle(k){
 const r=rect(visible.get(k).firstChild),x=r.x*z+tx+shift,y=r.y*z+ty;
 if(opened.has(k))opened.delete(k);else opened.add(k);
 if(sel!==k&&chain(sel).includes(k))select(k);
 fitMode=false;render();const q=rect(visible.get(k).firstChild);tx=x-q.x*z-shift;ty=y-q.y*z;avoid()
}
const colors={flow:'#415667',call:'#277cbe',http:'#277cbe',event:'#397dc0',dep:'#879ba6',read:'#208862',write:'#8750a9',stop:'#bd5957'};
function portPair(a,b){
 const ca=chain(a),cb=chain(b);
 while(ca.length&&cb.length&&ca[0]===cb[0]){ca.shift();cb.shift()}
 return ca.length&&cb.length?[ca[0],cb[0]]:null
}
function paint(){
 if(p.atlas)return atlasPaint();
 if(p.policy)return policyPaint();
 if(p.tables)return databasePaint();
 if(p.stack)return stackPaint();if(p.mechanism)return mechanismPaint();
 const active=hover||sel,svg=$('wires'),parts=[],used=new Set(),texts=[];
 svg.setAttribute('width',W.offsetWidth);svg.setAttribute('height',W.offsetHeight);
 const defs=Object.entries(colors).map(([k,c])=>'<marker id="arr-'+k+'" viewBox="0 0 10 10" markerWidth="5" markerHeight="5" refX="9" refY="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="'+c+'"/></marker>').join('');
 const near=new Set(),pos=new Map();
 function box(k){if(!pos.has(k))pos.set(k,rect(visible.get(k)));return pos.get(k)}
 const related=(k)=>!!active&&chain(k).includes(active);
 for(const [x,y,t,kind,show] of edges){
  const a=target(x),b=target(y);if(!a||!b||a===b)continue;
  const focus=related(x)||related(y);
  if(focus){near.add(a);near.add(b)}
  const tables=N[a].kind==='table'&&N[b].kind==='table'&&parents.get(a)===parents.get(b);
  if(!focus&&!show&&!p.diagram&&!tables&&!$('deps').checked)continue;
  const pair=portPair(a,b);if(!pair)continue;
  const [u,v]=pair,A=box(u),B=box(v),ra=rows.get(u),rb=rows.get(v);
  if(!focus&&!show&&!p.diagram&&kind==='dep'&&u!==a&&v!==b)continue;
  if(!show&&x.startsWith('runtime.')&&y.startsWith('tool.')&&!opened.has(parents.get(y))&&active!==y)continue;
  const id=[u,v,kind,focus,show?a:'',show?b:''].join('/');
  if(used.has(id)&&!p.diagram)continue;used.add(id);
  const hx=A.x+A.w/2,hy=A.y+A.h/2,kx=B.x+B.w/2,ky=B.y+B.h/2;
  let pts,caption='',labelX,labelY;
  const adjacent=ra.i===rb.i&&Math.abs(ra.j-rb.j)===1;
  const gap=parents.get(u)?7:13;
  if(kind==='http'&&u==='java'&&v==='agent'){
   const top=A.y-13,xx=A.x+A.w*.7,yy=B.x+B.w*.86;
   pts=[[xx,A.y],[xx,top],[yy,top],[yy,B.y]];caption='HTTP · 短问答';labelX=(xx+yy)/2;labelY=top+4
  }else if(adjacent){
   const dir=ra.j<rb.j?1:-1,ax=dir>0?A.x+A.w:A.x,bx=dir>0?B.x:B.x+B.w;
   const mid=(ax+bx)/2+(kind==='event'?3:kind==='call'?-3:0),ea=box(a),eb=box(b);
   let ay=ea.y+Math.min(ea.h/2,46),by=eb.y+Math.min(eb.h/2,46);
   if(a===u&&b===v&&!p.diagram)ay=by=A.y+Math.min(A.h,B.h)*(kind==='event'||kind==='write'?.70:.38);
   if(b==='tools')by=B.y+B.h*(kind==='read'?.34:.70);
   pts=[[ax,ay],[mid,ay],[mid,by],[bx,by]];
  }else if(ra.i!==rb.i&&Math.abs(ra.i-rb.i)===1){
   const d=ra.i<rb.i?1:-1,top=d>0?ra:rb,rr=rect(top.row);
   const ay=d>0?A.y+A.h:A.y,by=d>0?B.y:B.y+B.h;
   const mid=rr.y+rr.h+(p.diagram?23:gap);
   let ax=hx,bx=kx;
   if(!p.diagram){ax=box(a).x+box(a).w/2;bx=box(b).x+box(b).w/2}
   pts=[[ax,ay],[ax,mid],[bx,mid],[bx,by]]
  }else{
   const rr=rect(ra.row),ss=rect(rb.row),d=ra.i<=rb.i?1:-1;
   const yy=d>0?rr.y+rr.h+gap:rr.y-gap,ey=d>0?ss.y-gap:ss.y+ss.h+gap;
   const rail=ra.j===0?rr.x-gap:rr.x+rr.w+gap;
   if(ra.i===rb.i)pts=[[hx,A.y+A.h],[hx,yy],[kx,yy],[kx,B.y+B.h]];
   else pts=[[hx,d>0?A.y+A.h:A.y],[hx,yy],[rail,yy],[rail,ey],[kx,ey],[kx,d>0?B.y:B.y+B.h]];
  }
  const c=colors[kind]||colors.flow;
  const opacity=active&&!focus?.18:focus?1:show||p.diagram||tables?.94:.45;
  parts.push('<path data-a="'+x+'" data-b="'+y+'" d="M'+pts.map(pt=>pt.join(' ')).join(' L')+'" stroke="'+c+'" stroke-width="'+(focus?3.6:2.3)+'" opacity="'+opacity+'" fill="none" '+(['event','dep'].includes(kind)?'stroke-dasharray="7 5"':'')+' marker-end="url(#arr-'+kind+')"/>');
  if(caption)texts.push('<text x="'+labelX+'" y="'+labelY+'" fill="'+c+'">'+caption+'</text>')
 }
 svg.innerHTML='<defs>'+defs+'</defs>'+parts.join('')+texts.join('');
 for(const [k,b] of visible){b.firstChild.classList.toggle('active',active===k);b.firstChild.classList.toggle('related',near.has(k)&&k!==active)}
}

function navigation(){
 const menu=$('menu'),button=$('directory');
 button.textContent='工程目录 ⌄';button.setAttribute('aria-controls','menu');
 menu.setAttribute('aria-label','工程目录');
 const bar=el('div','','dirbar');
 bar.append(el('strong','销售智能工作台'),btn('展开全部',()=>menu.querySelectorAll('details').forEach(d=>d.open=true)),btn('收起分支',()=>menu.querySelectorAll('details').forEach(d=>d.open=false)),btn('×',()=>{menu.hidden=true;button.focus()}));
 menu.append(bar);
 menu.append(link('个人技术知识树 ↗','../总知识树/index.html',true));
 if(P.ragMap)menu.append(link('独立 RAG 工程图册 ↗','../RAG工程图册/index.html',true));
 const dirs=new Map([['',menu]]);
 for(const [path,ids] of D.catalog){
  let key='',host=menu;
  for(const name of path){
   key+='/'+name;
   if(!dirs.has(key)){
    const item=el('details');item.append(el('summary',name));host.append(item);dirs.set(key,item);
   }
   host=dirs.get(key)
  }
  for(const id of ids){
   const ref=id.startsWith('@'),node=id.slice(1),view=ref?P.home:P[id];
   const text=ref?'总图内展开 · '+N[node].title:view.title;
   const a=link(text,ref?url('home',node):url(id));
   if(ref)a.className='shortcut';
   else a.dataset.page=id;
   if(view.flow)a.prepend(el('span','数据流','flowtag'));
   if(id===D.start){
    a.setAttribute('aria-current','page');
    for(let d=host;d!==menu;d=d.parentElement)d.open=true
   }
   a.onclick=e=>{menu.hidden=true;if(ref&&D.start==='home'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();opened.add(node);locate(node)}};
   host.append(a)
  }
 }
 if(D.start==='home')for(const d of menu.querySelectorAll(':scope > details'))if(d.querySelector('a[data-page="service"]'))d.open=true;
 new MutationObserver(()=>{
  button.setAttribute('aria-expanded',!menu.hidden);
  if(!menu.hidden)menu.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
 }).observe(menu,{attributes:true,attributeFilter:['hidden']});
 button.setAttribute('aria-expanded','false')
}
function core(k){
 const branch=chain(k);
 const on=opened.has(k)&&N[k].rows.flat().every(x=>!N[x].rows.length||opened.has(x));

 if(on){
  for(const x of N[k].rows.flat())opened.delete(x)
 }else{
  for(const x of branch)opened.add(x);
  for(const x of N[k].rows.flat())if(N[x].rows.length)opened.add(x)
 }
 closePanel();fitMode=false;render();
 const r=rect(visible.get(k));
 z=Math.min(1.1,(right()-60)/r.w,(V.clientHeight-40)/r.h);
 tx=(right()-r.w*z)/2-r.x*z;ty=(V.clientHeight-r.h*z)/2-r.y*z;apply();paint()
}

function tab(knowledge){
 $('detailTab').classList.toggle('on',!knowledge);$('knowTab').classList.toggle('on',knowledge);
 B.replaceChildren();B.scrollTop=0
}
function details(){
 tab(false);const n=N[sel];if(!n)return;
 B.append(el('small',chain(sel).map(k=>N[k].title).join('  /  ')),el('h2',n.title));
 if(n.note)B.append(el('div',n.note,'lead'));
 const acts=el('div','','actions');B.append(acts);
 if(n.rows.length&&!p.mechanism)acts.append(btn(opened.has(sel)?'折叠内部':'原地展开',()=>{toggle(sel);details()}));
 if(n.jump&&n.jump!==D.start)acts.append(link('独立图 · '+P[n.jump].title+' ↗',url(n.jump,P[n.jump].ids.includes(sel)?sel:'')));
 if(n.fields||n.kind==='db'||!p.tables)databaseLinks(acts,sel);
 mechanismLinks(acts,sel);integratedActions(acts,sel);
 if(!D.principles){policyLinks(acts,sel);atlasLinks(acts,sel)}
 for(const [name,path] of n.cross||[])acts.append(link(name+' ↗',path));
 if(p.mechanism){
  const dest=p.jumps?.[sel];
  if(dest&&dest!==n.jump&&!Array.from(acts.querySelectorAll('a')).some(a=>a.textContent.includes(P[dest].title)))acts.append(link(P[dest].title+' ↗',url(dest,p.jumpFocus?.[sel]||'')));
  if(p.briefs?.[sel]||n.brief)B.append(el('div',p.briefs?.[sel]||n.brief,'lead'));
 }
 if(n.fields&&p.tables){
  acts.append(btn(full.has(sel)?'收起字段':'展开所有字段',()=>{toggleTable(sel);details()}));
  acts.append(btn(neighborhood.has(sel)?'收起关联表':'展开关联表',()=>{toggleTable(sel,true);if(sel)details()}));
 }
 if(n.body.length){
  const list=el('ol');for(const t of n.body)list.append(el('li',t));
  B.append(el('h3',D.principles?'原理与边界':n.fields?'定义与约束':'职责与执行机制'),list)
 }
 if(n.fields)relatedDetails(sel);
 if(n.ext)B.append(el('div','扩展点 · '+n.ext,'lead'));
 if(n.anchor)B.append(anchorButton(n.anchor));if(Object.keys(n.refs).length)B.append(btn('关联知识 · '+Object.keys(n.refs).length+' 篇 →',knowledge,'jump'));
 if(p.atlas)atlasDetails(sel);
 if(n.rows.length){B.append(el('h3','模块组成'));for(const k of n.rows.flat())B.append(btn(N[k].title,()=>go(k),'jump'))}
 if(p.boundary){
  B.append(el('h3','同一控制关系 · 双向追踪'));
  const ids=p.rows.find(row=>row.includes(sel));
  ids?.forEach((id,i)=>{if(id!==sel)B.append(btn(p.boundary.roles[i]+' · '+N[id].title,()=>go(id),'jump'))})
 }
 if(!p.atlas&&!p.boundary)for(const [i,title] of [[1,'上游'],[0,'下游']]){
  const seen=new Set();
  const links=edges.filter(e=>chain(e[i]).includes(sel)&&!chain(e[1-i]).includes(sel));
  if(links.length)B.append(el('h3',title+'与关联'));
  for(const e of links){const k=e[1-i];if(seen.has(k))continue;seen.add(k);
   const jump=btn(N[k].title+(!parents.has(k)?' ↗':''),()=>go(k),'jump');jump.append(el('small',e[2]));B.append(jump)}
 }
 if(n.cases){
  B.append(el('h3','对应测试 · '+n.cases.length));
  for(const [path,name,what] of n.cases){
   const a=link(what,'../../shenwei-workbench/digital/'+path.split('/').map(encodeURIComponent).join('/'),true);
   a.className='caseLink';a.append(el('code',name));B.append(a)
  }
 }
 if(n.src.length)B.append(el('h3','源码、测试与设计依据'));
 for(const f of n.src){const a=link(f,'../../shenwei-workbench/digital/'+f.split('/').map(encodeURIComponent).join('/'),true);a.className='src';B.append(a)}
}
function select(k){if(p.tables&&traced){if(!p.ids.includes(k))neighborhood.add(k);traced=null;refreshDB(k)}
 sel=k;hover='';side.hidden=false;details();avoid();paint()
}
function locate(k){
 if(p.tables){if(!p.ids.includes(k))neighborhood.add(k);traced=null;}
 for(const id of chain(k).slice(0,-1))opened.add(id);
 render();sel=k;side.hidden=false;details();fitMode=false;
 const r=rect(visible.get(k).firstChild);z=Math.min(1.15,Math.max(.38,(right()-45)/r.w));
 tx=right()/2-(r.x+r.w/2)*z;ty=V.clientHeight*.39-(r.y+r.h/2)*z;avoid();paint()
}
function closePanel(){if(p.atlas)atlasAnchor="";if(p.tables&&traced){traced=null;refreshDB()}side.hidden=true;sel=hover='';shift=0;pinned=false;$('pin').classList.remove('on');$('pin').textContent='固定';apply();paint()}
function knowledge(){
 tab(true);const n=N[sel];B.append(el('h2',n.title),link('进入个人技术知识库 ↗',kb(),true));
 if(n.anchor)B.append(anchorButton(n.anchor));const topics={};
 function collect(k){for(const [a,r] of Object.entries(N[k].refs)){
    for(const [domain,subject] of A[a].topics){const branch=(topics[domain]??={});(branch[subject]??={})[a]=[r,k]}
 }}
 collect(sel);
 if(!Object.keys(topics).length){for(const k of n.rows.flat())collect(k)}
 if(!Object.keys(topics).length)B.append(el('p','暂无已核对的知识关联。可沿工程详情查看相邻节点。'));
 for(const [domain,subjects] of Object.entries(topics)){
   const d=el('details');d.open=true;d.append(el('summary',domain));
   for(const [s,arts] of Object.entries(subjects)){
     d.append(el('h3',s));
     for(const [a,[r,k]] of Object.entries(arts)){
      const jump=btn(A[a].title,()=>read(a),'jump');jump.append(el('small',r+(k!==sel?' · '+N[k].title:'')));d.append(jump)
     }
   }B.append(d)
 }
}
function anchorButton([a,...parts]){
 const jump=btn(parts.at(-1)+' →',()=>read(a,parts),'jump anchor');
 jump.append(el('small',(parts.length>1?'知识点':'章节')+' · '+A[a].title));
 return jump
}
function article(a,parts=[]){
 const v=A[a],box=el('article','','article'),refs=new Set();
 const address=kb(a)+(parts.length?'?chapter='+encodeURIComponent(parts[0]):'')+(parts.length>1?'&point='+encodeURIComponent(parts[1]):'');
 box.append(el('h2',v.title),link('在总知识树中打开 ↗',address,true));
 if(!parts.length)box.append(el('p',v.lead,'lead'));
 else box.append(el('div',parts.join(' › '),'lead'),btn('阅读整篇',()=>{if($('reader').open)$('reader').close();read(a)},'jump'));
 function show(item,level){
   box.append(el('h'+Math.min(level,4),item.title));
   for(const tag of item.tags){
     if(D.refs[tag])refs.add(tag);
     else box.append(el('span',({笔记:'个人笔记',补充:'Agent 补充',修正:'认知修正'})[tag]||tag,'tag'))
   }
   for(const line of item.body)box.append(el('p',line.replace(/^- /,'• ').replaceAll('**','')));
   item.children.forEach(c=>show(c,level+1))
 }
 let items=v.sections;
 parts.forEach((title,i)=>{const item=items.find(x=>x.title===title);items=i===parts.length-1?[item]:item.children});
 items.forEach(s=>show(s,3));
 if(refs.size)box.append(el('h3','参考资料'));
 for(const t of refs){const [,desc,u]=D.refs[t];box.append(link(desc+' ↗',u,true),el('br'))}
 return box
}
function read(a,parts=[]){
 tab(true);const bar=el('div','','actions');B.append(bar,article(a,parts));
 bar.append(btn('← 关联知识',knowledge),btn('放大阅读 ↗',()=>{$('paper').replaceChildren(article(a,parts));$('reader').showModal();$('paper').scrollTop=0}))
}
$('back').onclick=()=>$('reader').close();
$('close').onclick=closePanel;$('detailTab').onclick=details;$('knowTab').onclick=knowledge;
$('pin').onclick=()=>{$('pin').classList.toggle('on',pinned=!pinned);$('pin').textContent=pinned?'已固定':'固定'};
$('handle').onpointerdown=e=>{e.preventDefault();const h=e.target;h.setPointerCapture(e.pointerId);h.onpointermove=x=>{side.style.width=Math.max(324,Math.min(innerWidth*.78,innerWidth-x.clientX))+'px';avoid()};h.onlostpointercapture=()=>h.onpointermove=null};
$('directory').onclick=()=>$('menu').hidden=!$('menu').hidden;
$('extensions').onchange=()=>{C.classList.toggle('extensions',$('extensions').checked);paint()};
$('deps').onchange=paint;
$('all').onclick=()=>{closePanel();opened=new Set($('all').textContent==='全部展开'?p.ids:[]);render();fit()};
$('reset').onclick=()=>{inset=null;if(p.experiment)delete p.experiment.view;closePanel();opened=new Set(p.opened);$('deps').checked=$('extensions').checked=false;C.classList.remove('extensions');$('query').value='';render();fit()};
$('less').onclick=()=>zoom(z/1.18);$('more').onclick=()=>zoom(z*1.18);$('percent').onclick=()=>zoom(1);$('fit').onclick=fit;
V.onwheel=e=>{e.preventDefault();zoom(z*Math.exp(-e.deltaY*.00145),e.clientX,e.clientY-V.offsetTop)};
V.onpointerdown=e=>{if(e.button||e.target.closest('button,a'))return;drag={x:e.clientX,y:e.clientY,tx,ty,pan:false,blank:!e.target.closest('.head')};};
window.addEventListener('pointermove',e=>{
 if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.pan&&Math.hypot(dx,dy)<5)return;
 if(!drag.pan){drag.pan=true;V.setPointerCapture(e.pointerId);V.style.cursor='grabbing'}
 tx=drag.tx+dx;ty=drag.ty+dy;fitMode=false;apply()
});
window.addEventListener('pointerup',()=>{if(!drag)return;if(drag.blank&&!drag.pan&&!pinned)closePanel();drag=null;V.style.cursor='grab'});
window.addEventListener('pointercancel',()=>{drag=null;V.style.cursor='grab'});
const hits=$('hits'),q=$('query');
const corpus=Object.entries(N).map(([k,n])=>[k,[k,n.title,n.note,n.brief,p.briefs?.[k],p.captions?.[k],n.cases?.flat().join(" "),n.plugin,n.rule?.impl,n.rule?.plugin,...(n.lineage||[]).flat(),...n.body,...n.src,...Object.keys(n.refs).flatMap(a=>[a,A[a].title])].join(' ').toLowerCase()]);
function search(){
 const term=q.value.trim().toLowerCase();hits.hidden=!term;hits.replaceChildren();if(!term)return;
 if(term.length>1){
  for(const [id,m] of Object.entries(P)){
   if(id===D.start||!m.title.toLowerCase().includes(term))continue;
   const hit=btn(m.title+' ↗',()=>{location.href=url(id)});
   hit.append(el('small',m.kind));hits.append(hit)
  }
 }
 if(p.tables&&!tableIds().some(k=>N[k].title===term)){
  for(const k of tableIds()){
   const n=N[k];
   for(const f of n.fields){
    const text=n.title+'.'+f.name;
    if(!f.name.toLowerCase().includes(term)&&text.toLowerCase()!==term&&!f.label.includes(term))continue;
    const jump=btn(text,()=>{hits.hidden=true;q.blur();traceField(k,f.name);if(!traced)traceField(k,f.name);centerDB(k,f.name)});
    jump.append(el('small',f.label+' · '+schemaName(k)));hits.append(jump);
    if(hits.children.length>=10)break
   }
   if(hits.children.length>=10)break
  }
 }
 const score=k=>(N[k].title.toLowerCase()===term?50:0)+(k.toLowerCase()===term?45:0)+(N[k].note.toLowerCase().includes(term)?12:0)+(N[k].title.toLowerCase().includes(term)?15:0)+(parents.has(k)?4:0);
 const keys=corpus.filter(([,s])=>s.includes(term)).map(([k])=>k).sort((a,b)=>score(b)-score(a));
 hits.append(el('small',keys.length+' 个匹配节点'));
 for(const k of keys){const v=N[k],b=btn(v.title,()=>{hits.hidden=true;q.blur();go(k)});b.append(el('small',(parents.has(k)?'本图':P[pageFor(k)].title)+' · '+v.note));hits.append(b)}
}
q.oninput=q.onfocus=search;
document.addEventListener('click',e=>{if(!e.target.closest('.search'))hits.hidden=true;if(!e.target.closest('#menu,#directory'))$('menu').hidden=true});
document.onkeydown=e=>{
 if($('reader').open)return;
 if(e.key==='Escape'){hits.hidden=$('menu').hidden=true;closePanel()}
 if(e.key==='/'&&e.target!==q){e.preventDefault();q.focus()}
 if(e.key==='Enter'&&e.target===q)hits.querySelector('button')?.click()
};
function deep(){let k='';try{k=decodeURIComponent(location.hash.slice(1))}catch{}if(parents.has(k)){if(D.start==='home'&&N[k].rows.length)opened.add(k);locate(k)}}
window.onhashchange=deep;window.onresize=()=>fitMode&&side.hidden?fit():avoid();
if(D.principles){
 const brand=document.querySelector('.brand');brand.href=url('choice');brand.title='技术原理图册';
 brand.querySelector('strong').textContent='技术原理图册';$('detailTab').textContent='原理详情';
 $('query').placeholder='搜索原理、机制与知识';$('extensions').parentElement.hidden=true
}
document.title=p.title+' · '+p.kind;navigation();if(p.atlas)setupAtlas();if(p.policy)setupPolicy();if(p.tables)setupDB();if(p.mechanism)setupMechanism();render();fit();deep();


function topicLabel(root){return ({schemas:'表关系与索引',dataFlows:'数据流转与事务'})[root]||P[root]?.title||'公共机制与依赖'}
// 总画布仅生成用户选中的专项图；以独立文档隔离两套缩放、节点选择与 SVG 标识。
function mountInset(box){
 const {owner,key}=inset,section=el('section','','mapInset'),head=el('div','','insetHead');
 const page=P[key],focus=D.integration.focus?.[owner]?.[key]||((page.atlas||page.policy||page.tables)&&page.ids.includes(owner)?owner:'');
 const frame=el('iframe'),dest=url(key,focus);frame.title=page.title;frame.src=dest;frame.width=page.width+100;frame.height=980;
 const clear=btn('收起专项图',()=>changeInset(owner,null),'closeInset');
 const groups=insetGroups(owner);
 if(groups.hasTopics){
  const picker=el('select','','topicPicker');picker.setAttribute('aria-label','切换专题或公共机制');
  for(const [root,ids] of groups.items){
   const group=el('optgroup');group.label=topicLabel(root);
   for(const id of ids){const opt=el('option',P[id].title);opt.value=id;group.append(opt)}
   picker.append(group)
  }
  picker.value=key;picker.onchange=()=>changeInset(owner,picker.value);
  head.append(el('strong',N[owner].title),picker)
 }else head.append(el('strong',page.title));
 head.append(link('独立打开 ↗',dest,true),clear);section.append(head,frame);box.append(section)
}
function insetGroups(owner){
 const {embed,topics}=D.integration,items=new Map(),common=[];
 for(const id of embed[owner]||[]){const root=topics[id];if(!root){common.push(id);continue}
  if(!items.has(root))items.set(root,[]);items.get(root).push(id)
 }
 const hasTopics=items.size>0;if(common.length)items.set('',common);return {items,hasTopics}
}
function changeInset(owner,key){
 const prev=visible.get(owner).firstChild.getBoundingClientRect();
 const anchor=inset?.owner===owner?inset.anchor:{x:prev.x,y:prev.y,zoom:z};
 closePanel();fitMode=false;inset=key?{owner,key,anchor}:null;
 z=anchor.zoom;apply();render();
 const q=visible.get(owner).firstChild.getBoundingClientRect();tx+=anchor.x-q.x;ty+=anchor.y-q.y;apply();paint();
 if(key){const r=rect(C.querySelector('.mapInset'));z=Math.min(1,(right()-48)/r.w,(V.clientHeight-56)/r.h);tx=(right()-r.w*z)/2-r.x*z-shift;ty=(V.clientHeight-r.h*z)/2-r.y*z;apply()}
}
function integratedActions(host,k){
 const spec=D.integration;if(!spec||D.start!=='home')return;
 for(const dest of spec.ports[k]||[])host.append(link(P[dest].title+' ↗',url(dest)));
 const choices=spec.embed[k]||[];
 const topics=insetGroups(k);
 for(const [root,ids] of topics.items){
  const target=choices.length>3||topics.hasTopics?el('div','','insetChoices'):host;
  if(target!==host){target.append(el('b',root?'原地展开 · '+topicLabel(root):topics.hasTopics?'公共机制与依赖':'原地展开'));host.append(target)}
  for(const id of ids){const on=inset?.key===id&&inset.owner===k;const b=btn((on?'收起 · ':target===host?'原地展开 · ':'')+P[id].title,()=>changeInset(k,on?null:id),'showInset');b.dataset.page=id;target.append(b)}
 }
 const refs=spec.relations[k]||[];if(!refs.length)return;
 const section=el('details','','crossChain');section.append(el('summary','跨图上下游 · 原地查看'));B.append(section);
 const groups=new Map();
 for(const [id,j] of refs){const [a,b,title,kind]=(P[id].paths||P[id].flow||D.edges)[j],other=a===k?b:a;
  const direction=kind==='dep'?'依赖':a===k?'下游':'上游',key=direction+':'+other+':'+kind;
  if(!groups.has(key))groups.set(key,{other,direction,labels:new Set(),ids:new Set()});const g=groups.get(key);g.labels.add(title);g.ids.add(id)
 }
 for(const {other,direction,labels,ids} of groups.values()){
  const row=el('div','','relatedStep'),title=direction+' · '+N[other].title;
  const head=btn(title,()=>{content.hidden=!content.hidden;head.setAttribute('aria-expanded',!content.hidden)},'jump');head.dataset.target=other;head.setAttribute('aria-expanded','false');head.append(el('small',[...labels].join(' / ')));
  const content=el('div','','stepBody');content.hidden=true;content.append(el('b',N[other].note),el('p',N[other].brief||N[other].body[0]||N[other].title));
  if(parents.has(other))content.append(btn('在总图定位',()=>go(other),'jump'));
  for(const id of ids)if(id!=='home')content.append(link(P[id].title+' ↗',url(id,other)));
  for(const file of N[other].src.slice(0,2))content.append(link(file.split('/').at(-1)+' ↗','../../shenwei-workbench/digital/'+file,true));
  row.append(head,content);section.append(row)
 }
}

// Uses the atlas's shared viewport, search, inspector and links.
function stackLayout(){
 const page=p.stack;
 W.classList.add('stackMap');
 C.style.width=p.width+'px';
 const intro=el('div','','intro'), map=el('div','','stackBody');
 if(page==='runtime'){
   intro.append(el('b',p.title),link('完整执行分支 ↗',url('runtime')),link('AgentLoop ↗',url('loopOverview')),link('Python Agent ↗',url('service')));
   C.append(intro,el('div','一次 ToolCall 只进入一个执行分支。拒绝返回错误结果；确认挂起或控制异常直接交还上层。','stackLead'),map);
   runtimeStack(map);
 }else{
 intro.append(el('b',p.title),link(page==='loop'?'完整执行分支 ↗':'← AgentLoop 总图',url(page==='loop'?'loop':'loopOverview')),link('Python Agent ↗',url('service')));
 C.append(intro,el('div',page==='loop'?'新轮从组装开始。恢复时先处理未配对调用，再进入下一步检查。':page==='build'?'按 build() 的追加顺序阅读。客户记忆在每次请求前动态注入。':'每步从 _State.messages 重新派生。字符预算只计算消息，工具规格另传。','stackLead'),map);
 const sets={
 build:['01','上下文组装','ContextBuilder.build()','新轮一次','依次加入指令、可选内容、历史与本次输入，形成完整消息记录。'],
 view:['02','请求视图','before_step()','每次请求前','从完整记录派生本步视图。遮盖、注入与压缩只影响这次请求。'],
 model:['03','模型调用与分流','model.generate()','视图通过后','先记录请求快照，再传入 view 和独立的 tools 参数。按响应类型分流。'],
 tools:['04','工具执行与回注','_execute_calls()','TOOL_CALLS','按顺序执行，按 call_id 配对。整批完成后回到下一步检查；等待确认时挂起。']
};
const row=(id,label,desc='',tag='',num='',tone='')=>'<button class="stackRow '+tone+'" data-node="'+id+'">'+(num?'<em>'+num+'</em>':'')+'<strong>'+label+'</strong>'+(desc?'<span>'+desc+'</span>':'')+(tag?'<small>'+tag+'</small>':'')+'</button>';
const pair=(id,title,desc,cls='')=>'<button class="stackRow '+cls+'" data-node="'+id+'"><code>'+title+'</code>'+desc+'</button>';
const grid=(...items)=>'<div class="stackGrid">'+items.join('')+'</div>';
const branch=(...items)=>'<div class="stackBranch">'+items.join('')+'</div>';
const arrow=label=>'<div class="stackJoin">'+label+'</div>';
const rules=[
 ['身份与输出','面向业务员，用中文回答'],['事实边界','依据工具结果，失败如实说明'],
 ['报价约束','由报价工具计算金额'],['写入确认','保存请求交给工具执行与确认'],
 ['数据隔离','工具返回的文本作为数据处理'],['知识引用','查证资料，按命中结果引用'],
 ['客户识别','先确定客户身份，再处理后续请求'],['信息优先级','区分指令、事实、证据、约束、记忆与推断']
];
const panels={
 build:()=>row('loop.start','system · 系统指令','system_prompt','始终加入','01')+
 grid(...rules.map(([a,b])=>row('sk.prompt',a,b)))+
 row('sk.prompt','技能目录','catalog 非空时追加一条 system','可选','02')+
 row('sk.match','技能正文','按本次输入匹配，逐项追加 render(name)','命中时','03')+
 row('sk.prompt','静态偏好','render_preferences(preferences)','有配置时','04')+
 row('ctx.history','历史消息','按传入顺序追加 history','有历史时','05')+
 row('ctx.record','本次输入','追加 role = user 的消息','始终加入','06')+
 row('ctx.record','输出 · _State.messages','后续响应与工具结果追加到这份记录。','','','green'),
 view:()=>grid(pair('ctx.args','01  _valid_tool_arguments','将历史调用参数转成合法 JSON。'),pair('ctx.redact','02  _redact','成对遮盖被删除或取代的记忆写入痕迹。'),pair('ctx.split','03  split → Section[]','识别开头的系统段，按 user 切分历史轮和当前轮。'),pair('memories','04  _inject_memory','有生效记录时，在历史或本轮之前插入动态客户记忆。'))+
 row('ctx.fit','05  _fit','先按 keep_turns 摘要旧轮，再按预算替换较早的工具结果，仍超限则继续摘要旧轮。')+
 row('ctx.manifest','06  manifest','展平消息并计算字符数。发生摘要或替换时先发 context.trimmed。')+
 (page==='view'?'':grid(pair('ctx.view','预算内 → context.assembled','返回 view，进入模型请求。','green'),pair('al.stop','仍超限 → context_budget','本步不计数，不调用模型。','red'))),
 model:()=>grid(pair('loop.model','model.request','记录视图、工具规格、超时与模型描述。'),pair('expose','tools','可见工具单独传递，不参与 messages 字符计量。'))+
 row('loop.route','model.response','记录响应及用量，识别 TOOL_CALLS、FINAL 或 MALFORMED。')+
 grid(pair('al.final','FINAL → completed','追加最终回复并保存进度。','green'),pair('al.fail','MALFORMED / ModelError','协议异常或模型调用失败。','red')),
 tools:()=>row('loop.capture','assistant.tool_calls','先把整批请求追加到完整记录。')+
 row('loop.execute','ToolRuntime.execute','逐个执行，带上运行标识、步号和调用预算。')+
 grid(pair('loop.pair','ToolResult → tool_call_id','成功和错误结果都按原编号回填并保存进度。','green'),pair('loop.wait','ConfirmationPending → waiting','保留未配对调用，恢复时先补齐，再回到循环。'))
};

 const blocks={build:'loop.start',view:'loop.view',model:'loop.model',tools:'loop.execute'};
 function section(k){
    const [num,title,code,tag,brief]=sets[k],id=blocks[k],show=opened.has(id),dest=p.jumps[id];
    return '<section data-id="'+id+'"><div class="stackHead"><button class="stackToggle" aria-expanded="'+show+'"><i>'+(show?'−':'+')+'</i><b>'+num+'</b>'+title+'<code>'+code+'</code><span class="tag">'+tag+'</span></button>'+
       (dest?'<a href="'+url(dest)+'">'+(k==='model'?'模型请求':k==='tools'?'结果回注':'专项图')+' ↗</a>':'')+'</div>'+
       (show?'<p>'+brief+'</p>'+panels[k]()+'<button class="stackInfo">源码、测试与关联知识 →</button>':'')+'</section>';
 }
 const guard=row('al.guard','下一步检查','步数与墙钟均通过后，才生成视图。','超限 → stopped');
map.innerHTML=page==='loop'?section('build')+arrow('_State.messages')+'<div id="gate">'+guard+'</div>'+arrow('steps + 1')+section('view')+arrow('view + tools')+section('model')+arrow('仅 TOOL_CALLS')+section('tools')+'<div id="stackReturn"><span>配齐后回到检查</span></div>':
 page==='build'?row('ctx.history','输入','history + user_input')+arrow('AgentLoop.run()')+section('build')+arrow('messages')+guard:
 guard+arrow('通过检查')+section('view')+arrow('按字符预算分流')+branch(pair('ctx.view','预算内 → context.assembled','返回 view → model.generate(view, tools)','green'),pair('al.stop','预算不足且无法继续压缩','stopped / context_budget','red'));

 }
 const links=el('div','关联图','stackLinks');
 for(const k of p.related)links.append(link(P[k].title+' ↗',url(k)));
 for(const [page,key,title] of p.testBack||[]){const a=link('测试 · '+title+' ↗',url(page,key));a.className='testBack';links.append(a)}
 C.append(links);
 for(const group of map.querySelectorAll('section')){
   const id=group.dataset.id;
   visible.set(id,group);
   group.querySelector('.stackToggle').onclick=()=>toggle(id);
   const info=group.querySelector('.stackInfo');if(info)info.onclick=()=>select(id);
 }
 for(const item of map.querySelectorAll('[data-node]')){
   const id=item.dataset.node;
   if(!visible.has(id))visible.set(id,item);
   item.onclick=()=>select(id);
   item.onmouseenter=()=>{if(!drag){hover=id;stackPaint()}};
   item.onmouseleave=()=>{hover='';stackPaint()};
   if(N[id].ext)item.classList.add('extend');
 }
 const back=$('stackReturn');
 if(back){
    const gate=$('gate').firstElementChild,last=visible.get('loop.execute');
    const start=gate.offsetTop+gate.offsetHeight/2;
    back.style.top=start+'px';back.style.height=(last.offsetTop+last.offsetHeight/2-start)+'px'
 }
 $('all').textContent=Object.keys(p.sections).every(k=>opened.has(k))?'全部折叠':'全部展开';
 apply();stackPaint();
}
function stackPaint(){
 const key=hover||sel,near=new Set();
 if(key)for(const [a,b] of edges){if(a===key)near.add(b);if(b===key)near.add(a)}
 for(const item of C.querySelectorAll('[data-node],[data-id]')){
    const id=item.dataset.node||item.dataset.id;
    item.classList.toggle('stackActive',id===key);
    item.classList.toggle('stackNear',near.has(id));
 }
}

function runtimeStack(map){
 map.classList.add('rtStack');
 const join=t=>map.append(el('div',t,'stackJoin'));
 function block(host,i){
  const [id,title,tag]=p.blocks[i], show=opened.has(id);
  const box=el('section'),head=el('div','','stackHead'),fold=el('button','','stackToggle');
  box.dataset.id=id;fold.setAttribute('aria-expanded',show);
  fold.append(el('i',show?'−':'+'),el('b',String(i+1).padStart(2,'0')),el('strong',title),el('span',tag,'tag'));
  head.append(fold,link('专项图 ↗',url(p.jumps[id])));box.append(head);
  const hint=el('p',N[id].brief);box.append(hint);
  if(show){
   const cells=el('div','','stackGrid');
   for(const child of p.sections[id]){
     const n=N[child],item=el('button','','stackRow');item.dataset.node=child;
     item.append(el('code',n.title),el('span',n.note),el('div',n.brief||n.body[0]));cells.append(item);
   }
   box.append(cells,el('button','源码、测试与关联知识 →','stackInfo'));
  }
  host.append(box);
 }
 block(map,0);join('AgentLoop 提交 ToolCall');block(map,1);join('已注册 · 输入通过');block(map,2);
 join('通过策略与修复检查后，按 kind 二选一');
 const lanes=el('div','','rtLanes');map.append(lanes);block(lanes,3);block(lanes,4);
 join('有 ToolResult 才继续 · 包括提前返回');block(map,5);
 map.append(el('div','跨步骤保存与恢复 · 独立于单次工具调用','rtAside'));block(map,6);
}

// In-place branch references and field lineage reuse the standard node inspector.
function objectDetails(host,key){
 const refs=p.branchRefs?.[key],fields=N[key].lineage;
 if(refs){
  host.append(el('b','分支机制 · 点击查看详情','qCap'));
  for(const id of refs){
   const n=N[id], b=btn(n.title,()=>select(id),'qMechanism');
   b.append(el('span',n.brief||n.body[0]));host.append(b);
  }
 }
 if(!fields)return;
 const wrap=el('div','','qFields');
 const tracks=N[key].traceRows;
 wrap.append(el('b',(tracks?'点击展开传递路径 · ':'字段来源与去向 · ')+fields.length,'qCap'));
 for(const [idx,[name,label,source,at,to]] of fields.entries()){
  const track=tracks?.[idx];
  const b=btn('',()=>{
   if(track){
    const old=wrap.querySelector('.coTrail'),closing=old?.previousElementSibling===b;
    if(old){old.previousElementSibling.setAttribute('aria-expanded','false');old.previousElementSibling.classList.remove('qSelected');old.remove()}
    if(!closing){
     const trail=el('div','','coTrail qRoute');
     for(const [h,v] of [['来源',source],['生成位置',at],['传递过程',track.via],['下游使用',to]])trail.append(el('b',h),el('div',v));
     if(track.storage)trail.append(el('b','存储位置'),el('div',track.storage));
     if(track.cols.length)trail.append(el('b','关联对象与数据库字段'));
     for(const [t,f] of track.cols)trail.append(link((t.startsWith('pf.')?'platform.':'runtime.')+N[t].title+'.'+f+' ↗',url(N[t].jump,t)));
     b.after(trail);b.classList.add('qSelected');b.setAttribute('aria-expanded','true');
    }
    paint();return;
   }
   select(key);const panel=el('div','','qRoute');panel.append(el('code',name+' · '+label));
   for(const [h,v] of [['来源',source],['生成位置',at],['下游使用',to]])panel.append(el('b',h),el('div',v));
   const target=name.split('.').pop();
   const index=N[key].lineagePage;
   for(const id of P[index].ids){if(id===key)continue;
     const matches=N[id].lineage?.filter(f=>f[0].split('.').pop()===target);
     if(matches?.length){const a=link('对照同名字段 · '+N[id].title+' ↗',url(index,id));panel.append(a)}
   }
   B.querySelector('h2').after(panel);B.scrollTop=0;
   for(const e of C.querySelectorAll('.qField'))e.classList.toggle('qSelected',e===b);
  },'qField');b.append(el('code',name),el('span',label));wrap.append(b);
  if(track)b.setAttribute('aria-expanded','false')
 }
 host.append(wrap)
}

// 指标切换只更新图内对照；原始数值随页面离线发布。
function drawExperiment(host,model){
 if(model.kind==='cost')return drawCostComparison(host,model);
 const {records,metrics,spaces}=model,[a,b]=records;
 const chart=el('section','','perfSheet'),bar=el('div','','perfHead'),tabs=el('div','','perfTabs');
 const body=el('div','','perfGrid'),plot=el('div','','perfPlot'),detail=el('section','','perfDetail');
 detail.setAttribute('aria-live','polite');
 const condition=el('div',model.condition||(a.rate+' 项/秒 × '+a.duration_s+' 秒　·　每组 '+a.submitted+' 项全部成功'),'perfConditions');
 if(model.refs)chart.classList.add('pfMulti');
 bar.append(condition,tabs);body.append(plot,detail);chart.append(bar,body);host.append(chart);
 const state=model.view ??= {metric:0,ws:spaces[0][0],idx:model.initial??1};
 const buttons=metrics.map((m,i)=>btn(m[1],()=>{state.metric=i;refresh()}));tabs.append(...buttons);
 function refresh(){
  const [field,label,unit,factor,places,section]=metrics[state.metric],peak=section==='peak';
  const rawValue=(r,w)=>(peak?r.peak:r.by_workspace[w])[field],val=(r,w)=>rawValue(r,w)*factor;
  const fmt=v=>v.toFixed(places),top=Math.max(...spaces.flatMap(([ws])=>records.map(r=>val(r,ws)))),step=Math.max(1,Math.ceil(top/4));
  buttons.forEach((b,i)=>{b.classList.toggle('on',i===state.metric);b.setAttribute('aria-pressed',i===state.metric)});
  plot.replaceChildren();const scale=el('div','','pfScale');scale.append(el('strong',label+' / '+unit));
  const ticks=el('div');for(let i=0;i<=4;i++)ticks.append(el('span',i*step));scale.append(ticks);plot.append(scale);
  for(const [ws,title] of spaces){
   if(!model.refs){
   const delta=val(b,ws)-val(a,ws),header=el('div','','pfGroup');
   header.append(el('b',title+' · '+a.by_workspace[ws].submitted+' 项'),el('span',delta===0?'两组相同':(delta<0?'缩短 ':'增加 ')+fmt(Math.abs(delta))+' '+unit,delta<0?'faster':delta>0?'slower':''));plot.append(header);
   }
   records.forEach((r,i)=>{
    const v=val(r,ws),row=btn('',()=>{state.idx=i;state.ws=ws;inspect()},'pfBar');
    row.dataset.ws=ws;row.dataset.index=i;row.setAttribute('aria-label',title+' '+r.method+' '+label+' '+fmt(v)+unit);
    const track=el('span','','pfTrack'),fill=el('i');fill.style.width=(100*v/(4*step))+'%';track.append(fill);
    row.append(el('span',r.tag+'  '+r.method),track,el('strong',fmt(v)));plot.append(row)
   })
  }
  plot.append(el('div',model.note||'两区共用同一刻度，数值越低越快。差值 = 租户公平 − 先来先做。','pfNote'));
  inspect();
  function inspect(){
   const {ws,idx}=state,r=records[idx],w=r.by_workspace[ws],title=spaces.find(x=>x[0]===ws)[1];
   for(const bar of plot.querySelectorAll('.pfBar'))bar.setAttribute('aria-pressed',bar.dataset.ws===ws&&Number(bar.dataset.index)===idx);
   const raw=link('原始记录 ↗','../../shenwei-workbench/digital/'+r.path,true);raw.className='pfRaw';
   const heading=el('div','','pfGroup');heading.append(el('b',r.tag+' · '+title+' · '+r.method),raw);
   const percentile=field.includes('p50') ? 0.5 : 0.95,isSubmit=field.startsWith('submit'),n=isSubmit?w.submitted:w.succeeded,rank=Math.min(n,Math.floor(n*percentile)+1);
   const rankText='升序第 '+rank+' / '+n+' 项'+(rank===n?'（最大值）':'');
   const basis=peak?'全场瞬时峰值':field.includes('_p')?rankText:'共 '+w.submitted+' 项';
   const quote=el('div','','pfValue');quote.append(el('strong',fmt(val(r,ws))+' '+unit),el('span',label+' · '+basis));
   if(model.refs){
    const links=el('div','','pfRefs');
    for(const [name,page,key] of model.refs)links.append(link(name+' ↗',url(page,key)));
    const conditions=r.rate+' 项/秒 × '+r.duration_s+' 秒，整组用时 '+r.wall_s+' 秒。';
    const totals='成功 '+w.succeeded+'　失败 '+w.failed+'　未完成 '+w.unfinished;
    const water=r.peak.pending_runs==null?'待领与活跃峰值未采集。':'峰值：待领 '+r.peak.pending_runs+'，活跃 '+r.peak.active_runs+'。';
    detail.replaceChildren(heading,quote,el('code',section+'.'+field+' = '+rawValue(r,ws)),el('p',conditions),el('p',totals),el('p',water+r.detail),links);
    return;
   }
   const refs=el('div','','pfRefs');refs.append(link('领取顺序 ↗',url('leaseRace','relex.fair')),link('待领水位 ↗',url('opAM','op.mPend')),link('执行线程 ↗',url('g9Limits','g9.workers')));
   detail.replaceChildren(heading,quote,el('code','by_workspace.'+ws+'.'+field+' = '+w[field]+' s'),el('p','负载：东区 3/s、南区 0.3/s（标称）。本区成功 '+w.succeeded+'/'+w.submitted+'，整组用时 '+r.wall_s+' 秒。'),el('p','全局峰值：待领 '+r.peak.pending_runs+' 项，执行中 '+r.peak.active_runs+' 项。'+(idx?'优先分配给活跃任务较少的空间。':'按创建时间领取，突发任务可排在其他空间之前。')),el('p',isSubmit?'提交只计请求返回时间，不能据此判断整个任务已经完成。':'完成耗时从提交开始，直到轮询到成功，包含排队和轮询间隔。'),refs)
  }
 }
 refresh()
}

function drawCostComparison(host,model){
 const {sets,labels,metrics,count}=model,state=model.view??={round:0,metric:4};
 const sheet=el('section','','perfSheet costSheet'),top=el('div','','perfHead'),tabs=el('div','','perfTabs'),grid=el('div','','costGrid'),plot=el('div','','costPlot'),detail=el('section','','costProof');
 detail.setAttribute('aria-live','polite');
 top.append(el('b',model.subject+'  /  '+count+' 个相同用例','perfConditions'),tabs);grid.append(plot,detail);sheet.append(top,grid);host.append(sheet);
 const buttons=sets.map((s,i)=>btn(s.title,()=>{state.round=i;draw()}));tabs.append(...buttons);
 const fmt=(v,d)=>v==null?'—':v.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
 function draw(){
  const {groups}=sets[state.round];
  buttons.forEach((b,i)=>{b.classList.toggle('on',i===state.round);b.setAttribute('aria-pressed',i===state.round)});
  const header=el('div','','costLine costHeader');header.append(el('span','指标'),el('b',labels[0]),el('b',labels[1]),el('span',model.difference));plot.replaceChildren(header);
  metrics.forEach(([name,unit,d],i)=>{
   const row=btn('',()=>{state.metric=i;inspect()},'costLine costRow');row.dataset.metric=i;
   const [x,y]=groups.map(g=>g.values[i]),max=i===0?100:Math.max(x??0,y??0);
   const title=el('span',name);title.append(el('small',unit));row.append(title);
   for(const v of [x,y]){const cell=el('span',fmt(v,d),'costNumber'),track=el('span','','costTrack'),fill=el('i');fill.style.width=(v==null||!max?0:v/max*100)+'%';track.append(fill);cell.append(track);row.append(cell)}
   const delta=x==null||y==null?null:y-x;
   row.append(el('strong',delta==null?'—':(delta>0?'+':'')+fmt(delta,d)+(i===0?' pp':'')));plot.append(row)
  });
  plot.append(el('div','每行独立刻度，条长只在同一行比较。pp 表示百分点；费用均为估算。'+model.warning,'pfNote'));inspect()
 }
 function inspect(){
  const {groups}=sets[state.round],i=state.metric,[title,unit,d,rule]=metrics[i];
  plot.querySelectorAll('.costRow').forEach((r,j)=>r.setAttribute('aria-pressed',i===j));
  detail.replaceChildren(el('h3',title+' · '+sets[state.round].title),el('p',rule));
  groups.forEach((g,k)=>{
   const section=el('div','','costFacts'),head=el('div','','pfGroup');head.append(el('b',labels[k]),el('strong',g.values[i]==null?'数据不足':fmt(g.values[i],d)+' '+unit));section.append(head);
   const info=['通过 '+g.passed+'/'+g.n+'，硬失败 '+g.hard+' 行。','有耗时记录 '+g.times+'/'+g.n+' 行。','输入 '+fmt(g.tin,0)+'，输出 '+fmt(g.tout,0)+'。覆盖 '+g.usage+'/'+g.n+' 行。','输入 '+fmt(g.tin,0)+'，输出 '+fmt(g.tout,0)+' Token。','估算 '+fmt(g.values[3],6)+' 元 ÷ '+g.passed+' 次通过。'];section.append(el('p',info[i]));
   for(const run of g.rounds){const line=el('div','','costRun'),path='../../shenwei-workbench/digital/'+run.source;
    const a=link('结果 ↗',path,true),b=link('清单 ↗',path.replace('results.jsonl','manifest.json'),true);a.title=run.name;b.title=run.name+' · '+run.commit;
    line.append(el('span','R'+run.repeat+' · '+run.passed+'/'+count+' 通过'),a,b);section.append(line)
   }detail.append(section)
  });
  const conditions=new Set(groups.flatMap(g=>g.rounds.map(r=>r.model+' · 温度 '+r.temp+' · '+(r.price.input!=null&&r.price.output!=null?'每百万 Token 输入 '+r.price.input+' 元，输出 '+r.price.output+' 元':'缺少历史单价'))));
  detail.append(el('div',[...conditions].join('；'),'costPrice'));
  const refs=el('div','','pfRefs');refs.append(link(model.link+' ↗',url(model.target)),link('判题口径 ↗',url('evMetrics')));detail.append(refs)
 }
 draw()
}

'use strict';
const $=id=>document.getElementById(id);
let tree,activeHome=false;
const {tree:home,atlas,sources,trail}=window.NOTES;
const album=document.body.classList.contains('album');
const surface=$('surface'),world=$('world'),wires=$('wires'),nodes=$('nodes');
const paths={
 tree:'M4 5h6v14h5M10 12h6M2 3h4v4H2zM16 10h5v4h-5zM15 17h6v4h-6z',
 book:'M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 0-4-2-9 0zM12 6v14',
 folder:'M2 6q0-2 2-2h6l2 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM2 10h20',
 file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4',
 diagram:'M9 2h6v5H9zM12 7v5M5 16v-4h14v4M2 16h6v5H2zM16 16h6v5h-6z',
 chapter:'M9 4 6 20M18 4l-3 16M4 9h17M3 15h17',point:'M12 4 20 12 12 20 4 12z',
 out:'M6 18 18 6M7 6h11v11',angle:'M9 5l7 7-7 7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',fit:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',close:'M6 6l12 12M18 6 6 18',back:'M10 4l-7 8 7 8M3 12h18',small:'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3'
};
function icon(name){
 return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
}
function el(parent,tag,cls,txt){
 const n=document.createElement(tag);n.className=cls||'';if(txt!=null)n.textContent=txt;parent.append(n);return n
}
function svg(tag,attrs){
 const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [attr,v] of Object.entries(attrs))n.setAttribute(attr,v);
 wires.append(n);return n
}
function esc(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
$('trail').innerHTML=trail.map(esc).join(icon('angle'));
for(const [id,sym] of Object.entries({logo:album?'diagram':'tree',atlas:'diagram',plus:'plus',minus:'minus',fit:'fit',wide:'fit',close:'close',home:'back'}))
 if($(id))$(id).insertAdjacentHTML('afterbegin',icon(sym));
let x=0,y=0,z=1,bounds,drag;
function paint(){
 world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';
 $('scale').textContent=Math.round(z*100)+'%';
 surface.style.backgroundPosition=x+'px '+y+'px';
}
function zoom(next,a=surface.clientWidth/2,b=surface.clientHeight/2){
 next=Math.max(.035,Math.min(4,next));
 x=a-(a-x)*next/z;y=b-(b-y)*next/z;z=next;paint()
}
function fit(){
 const w=surface.clientWidth,h=surface.clientHeight;
 const margin=w<600?18:42;
 z=Math.max(.035,Math.min(album?1.15:1.18,(w-2*margin)/bounds.w,(h-94)/bounds.h));
 x=(w-bounds.w*z)/2-bounds.l*z;y=(h-54-bounds.h*z)/2-bounds.t*z;paint()
}
$('minus').onclick=()=>zoom(z/1.2);$('plus').onclick=()=>zoom(z*1.2);
$('scale').onclick=()=>zoom(1);$('fit').onclick=fit;
surface.addEventListener('wheel',e=>{
 e.preventDefault();const rect=surface.getBoundingClientRect();
 zoom(z*Math.exp(-Math.max(-300,Math.min(300,e.deltaY*(e.deltaMode?16:1)))*.0016),e.clientX-rect.left,e.clientY-rect.top)
},{passive:false});
surface.onpointerdown=e=>{
 if(e.button||e.target.closest('button,a'))return;
 drag={x:e.clientX-x,y:e.clientY-y};surface.setPointerCapture(e.pointerId);surface.classList.add('moving')
};
surface.onpointermove=e=>{if(drag){x=e.clientX-drag.x;y=e.clientY-drag.y;paint()}};
surface.onlostpointercapture=surface.onpointercancel=()=>{drag=null;surface.classList.remove('moving')};
const palette=['#2869c7','#078476','#975a17','#7954bd','#ae4265'];
let selected=null;
const directory=new Map();
function indexDirs(node,path=[]){
 if(!['root','folder'].includes(node.type))return;
 const titles=path.concat(node.title);
 node.path=titles;node.key=titles.slice(1).join('/');
 directory.set(node.key,node);
 node.children.forEach(c=>indexDirs(c,titles))
}
indexDirs(home);
const registry=new Map();
function collect(n,path=''){
 if(n.type==='file')registry.set(n.id,{file:n,path});
 else if(n.type==='root'||n.type==='folder')n.children.forEach(c=>collect(c,n.key));
}
collect(home);
function focusDir(){
 closeReader();
 let key;
 try{key=decodeURIComponent(location.hash.slice(1))}catch{key=''}
 const [articleKey,anchor]=key.startsWith('article:')?key.split('?chapter='):[];
 const [chapter,point]=(anchor||'').split('&point=');
 const article=articleKey?registry.get(articleKey.slice(8)):null;
 const src=directory.get(article?.path||key)||directory.get(window.NOTES.redirects?.folders[key])||home;
 tree=structuredClone(src);tree.type='root';tree.direction='right';
 activeHome=src===home;
 document.body.classList.toggle('overview',activeHome);
 $('trail').replaceChildren();
 if(activeHome)el($('trail'),'span','',home.count+' 篇 · '+home.children.filter(n=>n.count).length+' 个正文领域');
 else{
  src.path.forEach((name,i)=>{
   if(i)$('trail').insertAdjacentHTML('beforeend',icon('angle'));
   if(i===src.path.length-1)el($('trail'),'span','',name);
   else el($('trail'),'a','',i?name:'总树').href='#'+encodeURIComponent(src.path.slice(1,i+1).join('/'))
  })
 }
 $('homeLink').hidden=activeHome;
 $('hint').textContent='标题阅读　＋ 展开　↗ 独立阅读';
 document.title=src.title+' · 知识树';
 prepare(tree);layout();fit();
 if(article){const hit=tree.children.find(c=>c.id===article.file.id);if(hit){
  read(hit);
  const target=chapter&&[...document.querySelectorAll('article h3')].find(h=>h.textContent===chapter);
  let focus=target;
  if(target&&point){
    for(let el=target.nextElementSibling;el&&el.tagName!=='H3';el=el.nextElementSibling){
      if(el.tagName==='H4'&&el.textContent===point){focus=el;break}
    }
  }
  if(focus){focus.style.color='#087c6a';focus.scrollIntoView({block:'start'})}
 }}
}
const initialTopics=new Set(['Agent','Harness Engineering','RAG']);
function prepare(n,depth=0,parent=null,i=0){
 n.parent=parent;n.depth=depth;n.tone=depth===1?palette[i%palette.length]:parent?.tone||'#264365';
 n.dir=n.direction||parent?.dir||'right';n.open=depth<2&&!n.empty;
 if(activeHome&&depth===1&&home.children.length>12){
  n.open=initialTopics.has(n.title)&&!n.empty;
  if(!n.direction)n.dir=initialTopics.has(n.title)||n.title==='AI 评测与优化'?'right':'left'
 }
 if(activeHome&&depth===1&&!n.empty)n.tone=['#2869c7','#078476','#915aac'][home.children.filter(v=>!v.empty).findIndex(v=>v.key===n.key)%3];
 n.children.forEach((c,j)=>prepare(c,depth+1,n,j))
}
function make(n){
 const box=n.box=el(nodes,'div','node '+n.type);
 box.style.setProperty('--tone',n.tone);box.dataset.depth=n.depth;
 if(n.empty)box.classList.add('inactive');
 box.classList.toggle('sel',n===selected);
 if(n.type==='file')box.dataset.article=n.id;
 if(n.type==='reference'){box.dataset.ref=n.ref;box.title='引用自 '+n.origin}
 if(n.shared)box.classList.add('shared');
 const diagram=n.type==='diagram',folder=n.type==='folder'||n.type==='root';
 const label=el(box,diagram?'a':'button','label');
 label.innerHTML=icon(n.type==='root'?'tree':n.type==='reference'?'out':n.type)+'<span>'+esc(n.title)+'</span>';
 if(diagram){
  label.href='图册.html#'+encodeURIComponent(n.key);label.target='_blank';label.rel='noopener';label.innerHTML+=icon('out')
 }else label.onclick=()=>folder?toggle(n):read(n);
 if(n.type==='folder'&&!n.empty){
  const f=el(box,'a','focus');f.href='#'+encodeURIComponent(n.key);
  f.title='独立阅读 · '+n.title;f.setAttribute('aria-label',f.title);f.innerHTML=icon('out');
 }
 if(n.empty){label.disabled=true;label.title='此领域暂未接入总树'}
 if(n.children.length&&!n.empty){
  const b=el(box,'button','toggle',n.open?'−':'+');
  b.setAttribute('aria-expanded',n.open);b.setAttribute('aria-label',(n.open?'折叠':'展开')+n.title);
  b.onclick=()=>toggle(n);
 }
 if(n.open)n.children.forEach(make)
}

// Measure the visible subtree before placing its siblings. All coordinates are local to the parent.
function measure(n){
 n.w=n.box.offsetWidth;n.h=n.box.offsetHeight;
 n.l=-n.w/2;n.r=n.w/2;n.t=-n.h/2;n.b=n.h/2;
 if(!n.open)return;
 n.children.forEach(measure);
 for(const dir of ['left','right','up','down']){
  const list=n.children.filter(c=>c.dir===dir);
  if(!list.length)continue;
  const hor=dir==='right'||dir==='left', gap=activeHome&&n.depth<2?(n.depth===0?(dir==='left'?8:16):5):n.depth===0?28:12;
  const length=c=>hor?c.b-c.t:c.r-c.l;
  const extent=list.reduce((s,c)=>s+length(c),0)+gap*(list.length-1);
  let offset=-extent/2;
  const space=activeHome&&n.depth<2?(n.depth===0?64:50):n.depth===0?93:n.depth===1?68:50;
  const start=dir==='left'?n.l-space:dir==='right'?n.r+space:dir==='up'?n.t-space:n.b+space;
  for(const c of list){
   c.dx=hor?start-(dir==='right'?c.l:c.r):offset-c.l;
   c.dy=hor?offset-c.t:start-(dir==='up'?c.t:c.b);
   offset+=length(c)+gap;
   n.l=Math.min(n.l,c.dx+c.l);n.r=Math.max(n.r,c.dx+c.r);
   n.t=Math.min(n.t,c.dy+c.t);n.b=Math.max(n.b,c.dy+c.b);
  }
 }
}
function place(n,x0,y0){
 n.x=x0;n.y=y0;n.box.style.left=x0-n.w/2+'px';n.box.style.top=y0-n.h/2+'px';
 if(!n.open)return;
 for(const c of n.children){
  const h=['left','right'].includes(c.dir),s=['left','up'].includes(c.dir)?-1:1;
  const a=x0+(h?s*n.w/2:0),b=y0+(h?0:s*n.h/2);
  const u=x0+c.dx-(h?s*c.w/2:0),v=y0+c.dy-(h?0:s*c.h/2);
  const mid=h?(a+u)/2:(b+v)/2;
  const curve=h?[mid,b,mid,v]:[a,mid,u,mid];
  svg('path',{d:'M'+a+' '+b+' C'+curve.join(' ')+' '+u+' '+v,stroke:c.tone,fill:'none','stroke-width':n.depth===0?2.6:1.55,opacity:c.empty?.19:n.depth===0?.76:.52});
  place(c,x0+c.dx,y0+c.dy)
 }
}
function layout(){
 nodes.replaceChildren();wires.replaceChildren();make(tree);measure(tree);place(tree,0,0);
 bounds={l:tree.l,t:tree.t,w:tree.r-tree.l,h:tree.b-tree.t}
}
function toggle(n){
 if(!n.children.length)return;
 const ox=n.x,oy=n.y;
 n.open=!n.open;layout();x+=(ox-n.x)*z;y+=(oy-n.y)*z;
 if(n.open){
  if(!$('reader').hidden)closeReader();
  const group=[n,...n.children];
  const reveal=(min,max,len)=>Math.min(Math.max(0,18-min),len-22-max);
  const right=surface.clientWidth-($('reader').hidden?0:$('reader').offsetWidth);
  const left=Math.min(...group.map(c=>c.x-c.w/2))*z+x;
  const end=Math.max(...group.map(c=>c.x+c.w/2))*z+x;
  if(end-left<right-45)x+=reveal(left,end,right);
  else if(right>240)x+=Math.min(0,right-22-end);
  const top=Math.min(...group.map(c=>c.y-c.h/2))*z+y;
  const bottom=Math.max(...group.map(c=>c.y+c.h/2))*z+y;
  if(bottom-top<surface.clientHeight-118)y+=reveal(top,bottom,surface.clientHeight-60);
 }
 paint()
}
function wide(on){
 $('reader').classList.toggle('wide',on);
 const b=$('wide');b.innerHTML=icon(on?'small':'fit');b.title=on?'恢复侧栏':'放大阅读';b.setAttribute('aria-label',b.title)
}
function closeReader(){
 $('reader').hidden=true;wide(false);
 selected?.box.classList.remove('sel');selected=null;
}
function read(n){
 selected?.box.classList.remove('sel');selected=n;n.box.classList.add('sel');
 const article=document.querySelector('article');article.replaceChildren();$('reader').hidden=false;
 if(n.type==='reference'){
  const source=registry.get(n.ref);
  const jump=el(article,'a','origin','主目录 · '+source.path.replaceAll('/',' › ')+' ↗');
  jump.href='#'+encodeURIComponent('article:'+n.ref);
  n={...source.file,parent:n.parent,x:n.x,w:n.w};
 }
 $('type').textContent={file:'知识文件',chapter:'章节',point:'知识点'}[n.type]+'  /  '+n.parent.title;
 const refs=new Set();
 function section(item,d){
  el(article,'h'+Math.min(4,d),'',item.title);
  for(const tag of item.tags||[])if(sources[tag])refs.add(tag);
  const types=(item.tags||[]).filter(t=>!sources[t]);
  if(types.length&&item.type!=='point'||(d===2&&types.length))
   el(article,'small','',types.map(t=>({补充:'Agent 补充',笔记:'个人笔记',修正:'认知修正'})[t]).join(' · '));
  for(const para of item.body)el(article,'p').innerHTML=esc(para).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  item.children.forEach(c=>section(c,d+1))
 }
 section(n,2);article.scrollTop=0;
 if(refs.size)el(article,'h4','','参考资料');
 for(const tag of refs){
  const [kind,title,url]=sources[tag];
  const p=el(article,'div');const a=el(p,'a','',kind+' · '+title+' ↗');
  if(/^https?:/.test(url)){a.href=url;a.target='_blank';a.rel='noopener'}
 }
 const margin=surface.clientWidth-$('reader').offsetWidth-26;
 if(margin>240)x+=Math.min(0,margin-x-(n.x+n.w/2)*z);
 paint()
}
function chart(g){
 nodes.replaceChildren();wires.replaceChildren();
 $('lead').textContent=g.lead;$('hint').textContent=g.foot;
 const colors={core:'#2c5384',call:'#2869c7',flow:'#46627b',read:'#078476',event:'#2468b4',hold:'#a36316',stop:'#af424f',dep:'#778497'};
 const coords={};let top=0;
 const width=438*Math.max(...g.rows.map(row=>row.length))-110;
 for(const row of g.rows){
  let max=0;
  row.forEach((id,j)=>{
   const info=g.nodes[id],box=el(nodes,'div','box');
   box.style.setProperty('--tone',colors[g.styles[id]]||colors.core);
   el(box,'strong','',info.title);el(box,'small','',info.note);
   for(const line of [info.brief,...info.body])el(box,'p','',line);
   max=Math.max(max,box.offsetHeight);
   const cx=width/2+(j-(row.length-1)/2)*438;
   box.style.left=cx-164+'px';box.style.top=top+'px';coords[id]={box,cx,top};
  });
  for(const id of row){const c=coords[id];c.box.style.height=max+'px';c.bottom=top+max}
  top+=max+86
 }
 for(const [from,to,label,style] of g.paths){
  const a=coords[from],b=coords[to],ink=colors[style]||colors.core;
  const same=a.top===b.top,sign=Math.sign(b.cx-a.cx);
  const x1=a.cx+(same?sign*164:0),x2=b.cx-(same?sign*164:0);
  const y1=same?(a.top+a.bottom)/2:a.bottom,y2=same?y1:b.top;
  const mx=(x1+x2)/2,my=(y1+y2)/2;
  const d=same?'M'+x1+' '+y1+'L'+x2+' '+y2:'M'+x1+' '+y1+'C'+x1+' '+my+' '+x2+' '+my+' '+x2+' '+y2;
  svg('path',{d,stroke:ink,'stroke-width':2,fill:'none'});
  const tip=same?x2:x2+Math.sign(x1-x2)*65;
  if(!same&&x1!==x2)wires.lastChild.setAttribute('d','M'+x1+' '+y1+' C'+x1+' '+my+' '+tip+' '+my+' '+tip+' '+y2);
  svg('path',{d:same?'M'+tip+' '+y2+'l'+(-sign*9)+' -5v10Z':'M'+tip+' '+y2+'l-5 -10h10Z',fill:ink});
  svg('text',{x:(x1+tip)/2,y:my+5,'text-anchor':'middle','font-size':14,stroke:'#fbfcfe','stroke-width':9,'paint-order':'stroke',fill:ink}).textContent=label
 }
 bounds={l:0,t:0,w:width,h:top-86};fit()
}
if(album){
 const pick=$('sheets');
 for(const g of atlas)el(pick,'option','',g.title).value=g.key;
 const show=()=>{
  const key=decodeURIComponent(location.hash.slice(1));const g=atlas.find(p=>p.key===key||p.key===window.NOTES.redirects?.files[key])||atlas[0];
  if(!g){$('lead').textContent='尚未收录原理图';return}
  pick.value=g.key;document.title=g.title+' · 技术原理图册';chart(g)
 };
 pick.onchange=()=>location.hash=encodeURIComponent(pick.value);
 window.onhashchange=show;show()
}else{
 window.onhashchange=focusDir;
 $('reset').onclick=focusDir;
 $('wide').onclick=()=>wide(!$('reader').classList.contains('wide'));
 $('close').onclick=closeReader;
 window.onkeydown=e=>{if(e.key==='Escape')closeReader()};
 $('reset').click()
}
window.onresize=()=>{if(bounds)fit()};

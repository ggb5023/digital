from pathlib import Path as P
import json,re,collections,html,urllib.parse,zipfile,hashlib,xml.etree.ElementTree as ET
def read(p):return P(p).read_text(encoding='utf-8-sig')
def J(p):return json.loads(read(p))
m=P('_维护')
lib=P('知识库')

rawdir=P('../知识笔记')
def save(p,s):
 P(p).parent.mkdir(parents=True,exist_ok=True)
 P(p).write_text(s,encoding='utf8')
def dump(p,obj):save(p,json.dumps(obj,ensure_ascii=False,indent=1))
def raw():
 for f in sorted(rawdir.glob('*.mm')):
  def v(x,path):
   t=x.get('TEXT','').strip()
   yield 'shared-'+f.stem+':'+x.get('ID'),t,path,len(x.findall('node'))
   for c in x.findall('node'):yield from v(c,path+[t])
  yield from v(ET.parse(f).getroot().find('node'),[])

import os
os.chdir(P(__file__).resolve().parent.parent)
ids=J(m/'条目标识.json')

R=list(raw())
result=J(m/'原始节点判定.json')
updates=J(m/'本轮补充.json')
assert set(result)=={r[0] for r in R}
def entry(k):
 return read(lib/ids[k]).splitlines()[0][2:]
rows=[];stack=[]
for i,(uid,t,path,n) in enumerate(R):
 a=result[uid];k=a.get('k')
 stack=stack[:len(path)]
 row=dict(id=uid,name=t or '（空节点）',depth=len(path),parents=stack[:],count=n,**a)
 if k:
  row['book']=entry(k)
  assert not a.get('chapter') or ('## '+a['chapter']+' [') in read(lib/ids[k]),(k,a.get('chapter'))
 rows.append(row);stack.append(i)
payload=dict(rows=rows,added=[dict(k=a['article'],name=entry(a['article']),chapter=a['title']) for a in updates])
save('原始笔记逐分支审查.html',read(m/'审查模板.html').replace('@@JSON@@',json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')))

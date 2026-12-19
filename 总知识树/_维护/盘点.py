from pathlib import Path as P
import json,re,collections,hashlib,xml.etree.ElementTree as ET
import os
out=P(__file__).resolve().parent
os.chdir(out.parent.parent)
def read(f):return P(f).read_text(encoding='utf-8-sig')
def dump(f,x): (out/f).write_text(json.dumps(x,ensure_ascii=False,indent=1),encoding='utf-8')
lib=P('总知识树/知识库')
old=P('个人技术知识库')
files={p.stem:p for p in sorted((old/'knowledge').glob('*.md'))}
def meta(f,k):
 m=re.search('^'+k+r':[ \t]*(.*)$',read(f),re.M)
 return m[1].split() if m else []
new={read(p).splitlines()[0]:p for p in lib.rglob('*.md')}
d=json.loads(read(old/'domains.json'))
dirs={p.name[:2]:p.name for p in lib.iterdir() if p.is_dir()}
assert len(new)==len(list(lib.rglob('*.md')))
def slug(s):return re.sub(r'[/:*?"<>|\\]',lambda m:dict(zip('/:*?"<>|\\','／：＊？＂＜＞｜＼'))[m[0]],s).strip(' .')
def digest(p):return hashlib.sha256(read(p).encode()).hexdigest()
def clean(k):return d['topics:'+k]['label']
home={};topics={}
for i,k in enumerate(d['topics:home']['children'],1):
 group=f'{i:02}'
 for j,a in enumerate([t for t in d[k]['children'] if t.startswith('topics:')],1):
  home[a[7:]]=dirs[group]
  topics[a[7:]]=f'{j:02} '+slug(d[a]['label'])
reg=out/'条目标识.json'
codes=json.loads(read(reg)) if reg.exists() else {}
count=collections.Counter()
for k,p in files.items():
 if k in codes:continue
 h=read(p).splitlines()[0]
 tag=meta(p,'领域')[0];scope=home[tag];sub=topics[tag]
 if h in new:
  assert read(p)==read(new[h]),k
  target=new[h].relative_to(lib).as_posix()
 else:
  count[scope,sub]+=1
  target=f'{scope}/{sub}/{count[scope,sub]:02} {slug(h[2:])}.md'
 codes[k]=target
assert len(codes)==len(set(s.casefold() for s in codes.values()))
assert {p.relative_to(lib).as_posix() for p in lib.rglob('*.md')}<=set(codes.values())
if reg.exists() and codes!=json.loads(read(reg)):raise ValueError('有未登记的旧稿，请先确认归属')
if not reg.exists():dump(reg.name,codes)
raw={};books={};reverse=collections.defaultdict(list);grouped=collections.defaultdict(list)
for p in sorted(P('知识笔记').glob('*.mm')):
 def walk(x,branch='',parents=()):
  uid='shared-'+p.stem+':'+x.get('ID'); assert uid not in raw
  name=x.get('TEXT') or '（空节点）'
  if len(parents)==1:branch=name
  raw[uid]=dict(file=p.name,branch=branch or '根节点',title=name,parents=parents)
  for y in x.findall('node'):walk(y,branch,parents+(uid,))
 walk(ET.parse(p).getroot().find('node'))
secs=json.loads(read(old/'pdf-sections.json'))
for p in sorted(P('知识笔记').glob('*.pdf')):
 for key,name in secs.get(p.stem,{'':'原图'}).items():
  raw['pdf:'+p.stem+('.'+key if key else '')]=dict(file=p.name,branch='白板',title=name,parents=[])
for topic,v in d.items():
 for j in v['children']:
  if j in raw:grouped[j].append(topic[7:])
reviews=json.loads(read(out/'原始节点判定.json'))
review_refs=collections.defaultdict(list)
for uid,record in reviews.items():
 if record.get('chapter'):review_refs[record['k']].append(uid)
refs=json.loads(read(lib/'_来源.json'))
arts={}
for k,path in codes.items():
 p=files[k];q=lib/path
 active=q if q.exists() else p
 title=read(active).splitlines()[0][2:]
 areas=meta(active,'领域')
 a=arts[k]=dict(title=title,path=path,now=q.is_file(),original=list(dict.fromkeys(meta(active,'原文')+review_refs[k])),links=meta(active,'关联'),topics=areas,hash=digest(p),edited=q.exists() and digest(q)!=digest(p),issues=[])
 for origin in a['original']:
  assert origin in raw,origin
  reverse[origin].append(k)
 for target in a['links']:assert target in codes,target
 for name,tags in re.findall(r'^## (.+?) \[(.*?)\]',read(active),re.M):
  tags=set(tags.split());mark={'笔记','补充','修正'}
  assert not tags-mark-refs.keys(),(k,tags-mark-refs.keys())
  if not tags&mark:a['issues'].append(name+' · 需要标注整理身份')
for k,r in raw.items():
 r.update(ref=reverse[k],ancestor=next((x for x in reversed(r['parents']) if reverse[x]),None),topics=grouped[k])
 r['status']='直接引用' if r['ref'] else '结构节点' if r['file'].endswith('.mm') and (len(r['parents'])<2 or r['title']=='（空节点）') else '上级有引用' if r['ancestor'] else '仅目录挂载' if r['topics'] else '待判读'
books={
 'harness.pdf':'按旧库的 15 个主题定位，不对应不同页。Model Gateway 的切换、降级与输出校验已并入运行时。',
 'python.pdf':'Python 语法、开发工具及编程实践等；旧索引仅挂接语言目录。暂存原图，按并发或异步阅读需要选取片段。',
 'whiteboard_exported_image (1).pdf':'后端入口、鉴权、请求校验、任务入队与事件推送。与 FastAPI、事务发件箱、SSE 对照。仅为原始设计草图。',
 'whiteboard_exported_image (2).pdf':'运行与步骤、检查点、模型调用、评测数据集及反馈表。与运行追踪、评测和数据建模对照；不据此推断当前工程表结构。'}
needs={'cs-future':'并发汇合前先分清等待超时、取消请求和真实终止。','dist-dag':'区分任务依赖、就绪条件与调度策略。','eval-mast':'多人协作的失败分类与首错归因。','eval-trace':'从观测记录复原决策过程。','llm-token':'解释预算的计量单位。','llm-window':'区分上下文上限、输入预算和生成预留。','llm-tools':'区分模型提出调用意图和执行器实际授权。','llm-vectors':'理解检索前先区分向量表示与相似度。','eval-funnel':'统一证据流失率和总体损失比例的分母。','infra-batching':'保留 vLLM 连续批处理原文，暂不外延建设推理框架。'}
for k,a in arts.items():
 a['incoming']=[x for x,y in arts.items() if y['now'] and k in y['links']]
 a['need']=needs.get(k,'')
 if k=='rag-quality' and '还需除以上一步通过数' in read(lib/a['path']):a['issues'].append('漏斗分母表述有歧义；与 eval-funnel 统一。')
 if k=='eval-funnel' and '(A−B)/A' not in read(lib/a['path'] if a['now'] else files[k]):a['issues'].append('复查阶段流失率的分母')
 if k=='se-tests' and '红阶段' in read(lib/a['path'] if a['now'] else files[k]):a['issues'].append('测试分层与 TDD 重叠，请核对')
def stats(items):return dict(collections.Counter(x['status'] for x in items))
mm=[v for v in raw.values() if v['file'].endswith('.mm')]
print('articles',len(arts),'in tree',sum(a['now'] for a in arts.values()),'distinct text',len(set(a['hash'] for a in arts.values())))
print('domains',collections.Counter(a['path'][:2] for a in arts.values()))
print('mm',stats(mm),'raw cited',sum(bool(a['original']) for a in arts.values()),'references',sum(len(a['links']) for a in arts.values()))
print('shared',sum(len({x.split('.')[0] for x in a['topics']})>1 for a in arts.values()),'pending links',[(k,len(a['incoming'])) for k,a in arts.items() if a['incoming'] and not a['now']])
print('issues',[k for k,a in arts.items() if a['issues']])
print('domain mismatch',[(k,v['path'],v['topics'][0]) for k,v in arts.items() if not v['path'].startswith(home[v['topics'][0]])])
print('branch without direct refs',[(p,b,len(l)) for p,b in sorted({(a['file'],a['branch']) for a in mm}) if len(l:=[r for r in mm if (r['file'],r['branch'])==(p,b)]) and not any(y['ref'] for y in l)])
payload=dict(domains=dirs,articles=arts,originals=raw,pdf=books,topics={k:clean(k) for k in topics})
dump('盘点数据.json',payload)

html=read(out/'清单模板.html').replace('@@DATA@@',json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'))
(out.parent/'建设清单.html').write_text(html,encoding='utf-8')

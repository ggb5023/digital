"""扫描真实目录、标题与原理图。只生成 data.js；不改动任何源文件。"""
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent
LIB = BASE / '知识库'
ROOT = LIB
# 键为相对展示根目录的实际路径。未配置的分支继承方向，根默认向右。
DIRECTIONS = {}
SOURCES = json.loads((LIB / '_来源.json').read_text(encoding='utf-8-sig'))
diagrams = []
# 稳定 ID 与展示标题分离。更名或移动只更新这张表中的路径。
registry = json.loads((BASE/'_维护'/'条目标识.json').read_text(encoding='utf-8-sig'))
by_path = {v:k for k,v in registry.items()}
if len({v.casefold() for v in registry.values()}) != len(registry):
    raise ValueError('多个 ID 指向同一知识文件')
seen = set()


def note(file):
    lines = file.read_text(encoding='utf-8-sig').splitlines()
    path = file.relative_to(LIB).as_posix()
    if path not in by_path:
        raise ValueError(f'请先在条目标识.json 注册 {path}')
    article_id = by_path[path]
    seen.add(article_id)
    links = [x for line in lines if line.startswith('关联:') for x in line[3:].split()]
    if set(links) - registry.keys():
        raise ValueError(f'{path} 的关联条目不存在：{set(links)-registry.keys()}')
    root = dict(type='file', id=article_id, title=file.stem, children=[], body=[])
    stack = [(1, root)]
    for line in lines:
        line = line.strip()
        if not line or (len(stack) == 1 and line.startswith(('领域:', '原文:', '关联:'))):
            continue
        if line.startswith('# '):
            root['title'] = line[2:]
            continue
        heading = re.match(r'^(#{2,})\s+(.+?)(?:\s+\[([^\]]+)\])?$', line)
        if heading:
            level = len(heading[1])
            tags = (heading[3] or '').split()
            for tag in tags:
                if tag not in SOURCES and tag not in ('笔记', '补充', '修正'):
                    raise ValueError(f'{file}: 未定义来源 {tag}')
            while stack[-1][0] >= level:
                stack.pop()
            node = dict(type='chapter' if level == 2 else 'point', title=heading[2],
                        children=[], body=[], tags=tags)
            stack[-1][1]['children'].append(node)
            stack.append((level, node))
            continue
        stack[-1][1]['body'].append(line)
    # 原笔记中带加粗标题的并列要点可独立展开，不把普通段落硬拆成节点。
    def points(node):
        for child in node['children']:
            points(child)
        items = [re.fullmatch(r'- \*\*(.+?)\*\*[。:：]?\s*(.+)', s) for s in node['body']]
        if node['type'] == 'chapter' and items and all(items) and not node['children']:
            node['children'] = [dict(type='point', title=m[1], body=[m[2]],
                                     tags=node['tags'], children=[]) for m in items]
            node['body'] = []
    points(root)
    return root


def scan(file):
    if file.is_dir():
        children = []
        for item in sorted(file.iterdir(), key=lambda p: p.name.casefold()):
            if not item.name.startswith(('_', '.')) and not item.is_symlink():
                child = scan(item)
                if child:
                    children.append(child)
        obj = dict(type='folder', title=re.sub(r'^\d+\s+', '', file.name), children=children)
    elif file.name.endswith('.图.json'):
        graph = json.loads(file.read_text(encoding='utf-8-sig'))
        ids = [x for row in graph['rows'] for x in row]
        if len(ids) != len(set(ids)) or set(ids) != graph['nodes'].keys():
            raise ValueError(f'{file}: 请核对图节点与行定义')
        if any(a not in ids or b not in ids for a, b, *_ in graph['paths']):
            raise ValueError(f'{file}: 无效连线')
        key = file.relative_to(LIB).as_posix()
        diagrams.append(dict(key=key, **graph))
        obj = dict(title=graph['title'], type='diagram', key=key, children=[])
    elif file.suffix.lower() == '.md':
        obj = note(file)
    else:
        return None
    path = file.relative_to(ROOT).as_posix()
    if path in DIRECTIONS:
        direction = DIRECTIONS[path]
        if direction not in ('right', 'left', 'up', 'down'):
            raise ValueError(f'无效方向 {direction}')
        obj['direction'] = direction
    return obj


tree = scan(ROOT)
if registry.keys() - seen:
    raise ValueError(f'目录缺少已登记知识文件：{registry.keys()-seen}')
tree.update(type='root',title='个人技术知识树')
index={}
articles={}
def catalogue(n, path=''):
    if n['type']=='file':
        articles[n['id']]=(path,n['title'])
    elif n['type'] in ('root','folder'):
        key='/'.join(filter(None,[path,n['title']])) if n['type']=='folder' else ''
        if key in index: raise ValueError(key)
        index[key]=n
        for c in n['children']:catalogue(c,key)
catalogue(tree)
conf=BASE/'_维护'
cross=json.loads((conf/'共享入口.json').read_text(encoding='utf8'))
migration=json.loads((conf/'目录迁移.json').read_text(encoding='utf8'))
for folder, items in cross.items():
    if folder not in index:
        prefix,title=folder.rsplit('/',1)
        node=dict(type='folder',title=title,shared=True,children=[])
        index[prefix]['children'].append(node)
        index[folder]=node
    parent=index[folder]
    own={item['id'] for item in parent['children'] if item['type']=='file'}
    for key in items:
        origin,title=articles[key]
        if key in own:raise ValueError((folder,key))
        own.add(key)
        parent['children'].append(dict(type='reference',ref=key,origin=origin,title=title,children=[]))

def tally(n):
    if n['type']=='file': return 1
    if n['type'] in ('diagram','reference'): return 0
    n['count']=sum(tally(c) for c in n['children'])
    n['empty']=not n['count'] and all(c.get('empty',False) for c in n['children'])
    return n['count']
print(tally(tree),'篇')
for child in tree['children']:
    if child.get('empty'):child['direction']='left'
data = dict(tree=tree, atlas=diagrams, sources=SOURCES, redirects=migration,
            trail=list(ROOT.relative_to(LIB).parts))
payload = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
(BASE / 'data.js').write_text('window.NOTES = ' + payload + ';\n', encoding='utf-8')
print(f'{ROOT.name}：{len(list(ROOT.rglob("*.md")))} 篇笔记，{len(diagrams)} 张原理图')

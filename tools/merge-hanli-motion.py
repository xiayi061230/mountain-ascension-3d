import struct,json,sys,copy
from pathlib import Path
def load(path):
 f=Path(path).read_bytes();assert f[:4]==b'glTF';n,t=struct.unpack_from('<II',f,12);assert t==0x4e4f534a
 j=json.loads(f[20:20+n]);b=f[28+n:];assert len(b)>=j['buffers'][0]['byteLength'];return j,b
def save(path,j,b):
 data=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode();data+=b' '*((-len(data))%4);b+=b'\0'*((-len(b))%4)
 Path(path).write_bytes(b'glTF'+struct.pack('<II',2,28+len(data)+len(b))+struct.pack('<II',len(data),0x4e4f534a)+data+struct.pack('<II',len(b),0x004e4942)+b)
target,source,out=sys.argv[1:];a,ab=load(target);s,sb=load(source)
mapping={n['name']:i for i,n in enumerate(a['nodes'])}
# Verify rest transforms are identical to the original skin bind hierarchy.
for n in s['nodes']:
 old=a['nodes'][mapping[n['name']]]
 for k in ('translation','rotation','scale','matrix'):
  assert n.get(k)==old.get(k),(n['name'],k,n.get(k),old.get(k))
ab+=b'\0'*((-len(ab))%4);off=len(ab);ab+=sb
av=len(a['bufferViews']);aa=len(a['accessors'])
for v in s['bufferViews']:
 v=copy.deepcopy(v);v['byteOffset']=v.get('byteOffset',0)+off;a['bufferViews'].append(v)
for v in s['accessors']:
 v=copy.deepcopy(v);v['bufferView']+=av;a['accessors'].append(v)
a['animations']=copy.deepcopy(s['animations'])
for anim in a['animations']:
 for x in anim['samplers']:x['input']+=aa;x['output']+=aa
 for ch in anim['channels']:ch['target']['node']=mapping[s['nodes'][ch['target']['node']]['name']]
a['buffers'][0]['byteLength']=len(ab);save(out,a,ab)
print('merged',len(a['animations']),'motions',len(ab),'bytes of binary; mesh and skin unchanged')

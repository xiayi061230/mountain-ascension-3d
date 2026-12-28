"""Original 12 character meshes fitted to MakeHuman's CC0 base topology.
Run with path to the CC0 assets directory, e.g. ../hanli_prototype/assets.
The face is not a photograph on a sphere: the surface includes nose, eyelids,
lips, ears, chin, eye sockets and neck with fitted independent eyeballs.
"""
import sys, json, zipfile, math, base64, io
from pathlib import Path
from collections import defaultdict
import numpy as np
from PIL import Image
A=Path(sys.argv[1] if len(sys.argv)>1 else '../hanli_prototype/assets')
D=Path('dist/art/characters');D.mkdir(parents=True,exist_ok=True)
def objdata(path):
    V=[];UV=[];F=[];G=[];grp='body'
    for l in open(path):
        a=l.split()
        if not a:continue
        if a[0]=='v':V.append(tuple(map(float,a[1:4])))
        elif a[0]=='vt':UV.append(tuple(map(float,a[1:3])))
        elif a[0]=='g':grp=a[1]
        elif a[0]=='f':
            ff=[];tt=[]
            for k in a[1:]:
                b=k.split('/');ff.append(int(b[0])-1);tt.append(int(b[1])-1 if len(b)>1 and b[1] else 0)
            F.append((ff,tt));G.append(grp)
    return np.array(V,dtype=float),np.array(UV,dtype=float),F,G
base,uv,faces,groups=objdata(A/'base.obj')
allbody=[(f,t) for (f,t),g in zip(faces,groups) if g=='body']
headfaces=[(f,t) for f,t in allbody if base[f,1].mean()>5.77 and abs(base[f,0].mean())<1.16]
handfaces={s:[(f,t) for f,t in allbody if (s*base[f,0]).mean()>4.02] for s in [-1,1]}
weights=dict(json.loads((A/'morph_weights.json').read_text()))
delta={}
def target(filename):
    if filename in delta:return delta[filename]
    data=np.zeros_like(base);p=A/filename
    if p.exists():
        for l in p.read_text().splitlines():
            a=l.split()
            if len(a)==4 and a[0].isdigit():data[int(a[0])]=[float(v) for v in a[1:]]
    delta[filename]=data
    return data
# Unique morph design, relative to the CC0 neutral human rather than copying another face.
# Face proportions and hair are independently set for each character.
profiles={
'han':('m','young','long01',1.0,1.0,1.0,{'head_head-oval':.22,'chin_chin-bones-incr':.40,'mouth_mouth-scale-horiz-incr':.14,'nose_nose-scale-depth-incr':.20,'eyes_l-eye-height1-incr':.48,'eyes_r-eye-height1-incr':.48,'eyes_l-eye-height2-incr':.43,'eyes_r-eye-height2-incr':.43,'eyes_l-eye-scale-incr':.18,'eyes_r-eye-scale-incr':.18}),
'nan':('f','young','long01',.93,1.00,.91,{'head_head-oval':.44,'chin_chin-width-decr':.30,'eyes_l-eye-height1-incr':.19,'eyes_r-eye-height1-incr':.19,'nose_nose-scale-horiz-decr':.28}),
'li':('m','old','ponytail01',1.08,1.01,1.0,{'head_head-rectangular':.22,'chin_chin-width-incr':.18,'cheek_l-cheek-bones-incr':.24,'cheek_r-cheek-bones-incr':.24}),
'hong':('f','young','ponytail01',1.0,1.03,.98,{'head_head-oval':.24,'chin_chin-jaw-drop-incr':.13,'eyebrows_eyebrows-angle-up':.41,'nose_nose-greek-incr':.19}),
'zi':('f','young','long01',.91,1.04,1.0,{'head_head-oval':.56,'chin_chin-width-decr':.34,'mouth_mouth-scale-horiz-decr':.15,'eyes_l-eye-corner2-up':.28,'eyes_r-eye-corner2-up':.28}),
'yuan':('f','young','long01',.95,1.06,.94,{'head_head-fat-decr':.27,'chin_chin-height-incr':.17,'eyebrows_eyebrows-trans-down':.14,'nose_nose-volume-decr':.14}),
'yin':('f','young','long01',.91,.99,.97,{'head_head-oval':.38,'eyes_l-eye-scale-incr':.25,'eyes_r-eye-scale-incr':.25,'eyes_l-eye-corner2-up':.40,'eyes_r-eye-corner2-up':.40}),
'xin':('f','young','ponytail01',.98,1.0,.95,{'head_head-fat-decr':.09,'chin_chin-width-decr':.14,'nose_nose-hump-decr':.21,'mouth_mouth-scale-horiz-decr':.10}),
'hanY':('f','young','ponytail01',1.01,.96,.98,{'head_head-oval':.13,'eyes_l-eye-scale-incr':.24,'eyes_r-eye-scale-incr':.24,'cheek_l-cheek-volume-decr':0,'cheek_r-cheek-volume-decr':0}),
'lei':('m','old','long01',1.0,1.07,1.02,{'head_head-fat-decr':.25,'head_head-rectangular':.16,'eyebrows_eyebrows-trans-down':.13,'nose_nose-scale-depth-incr':.28}),
'man':('m','young','ponytail01',1.16,1.00,1.12,{'head_head-rectangular':.42,'chin_chin-width-incr':.38,'chin_chin-bones-incr':.40,'nose_nose-scale-horiz-decr':0}),
'wang':('m','young','long01',.96,1.07,.98,{'head_head-fat-decr':.24,'head_head-oval':.34,'eyebrows_eyebrows-angle-up':.41,'chin_chin-height-incr':.18}),
'song':('f','young','long01',.91,1.035,.93,{'head_head-oval':.52,'chin_chin-width-decr':.37,'chin_chin-height-incr':.12,'nose_nose-scale-horiz-decr':.27,'eyes_l-eye-corner2-up':.17,'eyes_r-eye-corner2-up':.17,'eyes_l-eye-height1-incr':.39,'eyes_r-eye-height1-incr':.39,'mouth_mouth-scale-horiz-decr':.12})
}
def deform(id,spec):
    sex,age,hair,sx,sy,sz,custom=spec
    v=base.copy()
    # MakeHuman ethnicity/age/sex targets taken from the official CC0 repository.
    macro='morph/macrodetails_asian-'+('male' if sex=='m' else 'female')+'-'+age+'.target'
    v+=target(macro)
    universal='morph/macrodetails_universal-'+('male' if sex=='m' else 'female')+'-'+age+'-averagemuscle-averageweight.target'
    v+=target(universal)*.7
    if age=='young':v+=target('morph/macrodetails_proportions_'+('male' if sex=='m' else 'female')+'-young-averagemuscle-averageweight-idealproportions.target')*.5
    if id=='man':v+=target('morph/macrodetails_universal-male-young-maxmuscle-averageweight.target')*.75
    for name,w in weights.items():
        if 'macrodetails' in name:continue
        short=name.split('/')[-1][:-7]
        if sex=='f':w*=.53
        if age=='old':w*=.48
        v+=target(name)*custom.get(short,w)
    return v
def fit_proxy(rel,v):
    folder=A/rel;stem=folder.name;verts,uvs,f,g=objdata(folder/(stem+'.obj'));mapping=[];sc=[1.,1.,1.];read=False
    for l in open(folder/(stem+'.mhclo')):
        a=l.split()
        if not a:continue
        if a[0] in ['x_scale','y_scale','z_scale']:
            i,j,den=int(a[1]),int(a[2]),float(a[3]);axis='xyz'.index(a[0][0]);sc[axis]=abs(v[i,axis]-v[j,axis])/den
        elif a[0]=='verts':read=True
        elif read and len(a)==9 and a[0].lstrip('-').isdigit():mapping.append((list(map(int,a[:3])),list(map(float,a[3:6])),list(map(float,a[6:]))))
        elif read and len(a)==1 and a[0].isdigit():mapping.append(([int(a[0])]*3,[1,0,0],[0,0,0]))
        elif read and mapping:break
    assert len(mapping)==len(verts),(rel,len(mapping),len(verts))
    vt=np.array([sum(v[i]*w for i,w in zip(ids,ws))+np.array(offs)*sc for ids,ws,offs in mapping])
    return vt,uvs,f
def b64(a):return base64.b64encode(a.tobytes()).decode('ascii')
def pack(v,uvs,fs,reverse=True):
    # preserve UV seams while averaging normals over original anatomical vertices
    normals=np.zeros_like(v);it=[];pp=[];tu=[];ids=[];mapping={}
    for ff,tt in fs:
        for j in range(1,len(ff)-1):
            q=[0,j+1,j] if reverse else [0,j,j+1]
            vi=[ff[k] for k in q];ti=[tt[k] for k in q];a,b,c=v[vi]
            n=np.cross(b-a,c-a)
            for i in vi:normals[i]+=n
            for i,t in zip(vi,ti):
                key=(i,t)
                if key not in mapping:
                    mapping[key]=len(pp);pp.append(v[i]);tu.append(uvs[t]);ids.append(i)
                it.append(mapping[key])
    norm=normals[ids];norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-10)
    assert len(pp)<65536
    return [b64(np.round(np.array(pp)*10000).astype('<i2')),b64(np.clip(np.round(norm*127),-127,127).astype('i1')),b64(np.clip(np.round(np.array(tu)*65535),0,65535).astype('<u2')),b64(np.array(it,dtype='<u2')),len(it)//3]
def hand(v,side):
    # anatomical real hand plus wrist, rotated into a resting/weapon holding pose.
    fs=handfaces[side]
    ids=sorted(set(i for f,t in fs for i in f));p=v[ids]
    wrist=p[(side*base[ids,0])<4.24].mean(0)
    tip=p[(side*base[ids,0])>4.78].mean(0)
    d=tip-wrist;d/=np.linalg.norm(d)
    # longitudinal y, side across palm, dorsal depth; right handed frame.
    u=np.cross(d,np.array([0,0,1.]));u/=np.linalg.norm(u);n=np.cross(u,d)
    r=v-wrist
    # transform determinant preserved: x axis side vector, y points wristwards, z reverse normal.
    q=np.stack((-r@n*.68,-r@d,-r@u),axis=1)*.095
    q[:,1]-=.535
    return pack(q,uv,fs,False)
only=sys.argv[2] if len(sys.argv)>2 else None
assets={}
if only:
    data=(D/'mesh-data.js').read_text().split('export const HEADS=',1)[1].strip().rstrip(';')
    assets=json.loads(data)
for id,spec in profiles.items():
    if only and id!=only:continue
    sex,age,hair,sx,sy,sz,custom=spec;v=deform(id,spec)
    hi=sorted(set(i for f,t in headfaces for i in f))
    top=v[hi,1].max();centerz=(v[hi,2].max()+v[hi,2].min())/2
    # stable costume interface; y≈1.57 neck base, y≈1.98 skull dome
    m=.152
    def trans(q):
        q=np.array(q);return np.stack((q[:,0]*m*sx,1.978+(q[:,1]-top)*m*sy,-(q[:,2]-centerz)*m*sz+.020),axis=1)
    head=trans(v);neck=head[:,1]<1.675
    # Smooth neck-to-collar transition; irregular cut boundary stays under fabric.
    blend=np.clip((1.675-head[:,1])/.105,0,1)
    head[neck,0]*=(1-.36*blend[neck]);head[neck,2]=.018+(head[neck,2]-.018)*(1-.39*blend[neck]);head[neck,1]-=.058*blend[neck]
    records={'skin':pack(head,uv,headfaces),'handL':hand(v,-1),'handR':hand(v,1)}
    for name,rel in [('eyes','eyes/high-poly'),('brows','eyebrows/eyebrow009' if sex=='m' else 'eyebrows/eyebrow001'),('lashes','eyelashes/eyelashes01'),('hair','hair/'+hair)]:
        a,b,c=fit_proxy(rel,v);q=trans(a)
        if name=='eyes':q[:,2]-=.004
        if name=='hair':
            # natural longer back lengths, specific silhouettes by character
            mult={'han':1.05,'nan':1.05,'li':.72,'hong':.91,'zi':1.24,'yuan':1.16,'yin':1.21,'xin':.82,'hanY':.70,'lei':1.13,'man':.68,'wang':.92,'song':1.26}[id]
            q[:,1]=np.where(q[:,1]<1.69,1.69+(q[:,1]-1.69)*mult,q[:,1])
        records[name]=pack(q,b,c)
    assets[id]={'female':sex=='f','hairStyle':hair,'parts':records}
    print(id,{k:r[-1] for k,r in records.items()})
(D/'mesh-data.js').write_text('/* CC0 MakeHuman topology, independently fitted for 12 characters. Generated by tools/build-character-meshes.py. */\nexport const HEADS='+json.dumps(assets,separators=(',',':'))+';\n')
if only:sys.exit(0)
def save(src,dest,maxsize=2048):
    im=Image.open(src);im.thumbnail((maxsize,maxsize),Image.Resampling.LANCZOS)
    im.save(D/dest,format='WEBP',quality=90,method=5)
save(A/'skins/young_asian_male/young_lightskinned_male_diffuse3.png','skin-m.webp')
with zipfile.ZipFile(A/'makehuman_assets.zip') as z:
    for key,out in [('skins/young_asian_female/young_lightskinned_female_diffuse3.png','skin-f.webp')]:
        save(io.BytesIO(z.read(key)),out)
    # if old skin available, use it for the two elder variants.
    opts=[p for p in z.namelist() if 'old' in p and '.png' in p and '/skins/' not in p and 'male' in p and 'diffuse' in p and 'female' not in p]
    print('old texture candidates',opts)
save(A/'eyes/materials/brown_eye.png','iris.webp',1024)
save(A/'eyebrows/eyebrow009/eyebrow009.png','brow-m.webp',512)
save(A/'eyebrows/eyebrow001/eyebrow001.png','brow-f.webp',512)
save(A/'eyelashes/eyelashes01/eyelashes01.png','lash.webp',512)
for h in ['long01','ponytail01']:save(A/('hair/'+h+'/'+h+'_diffuse.png'),h+'.webp',2048)
print('done',sum(p.stat().st_size for p in D.iterdir()))

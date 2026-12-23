# 把 MakeHuman／MPFB2 的 CC0 人體打包成 game/js/bodydata.js
# 用法：blender -b --factory-startup -P tools/build_body.py
# 素材來源與授權見 game/ASSETS.md；原始檔放在 assets_src/（不進 git）
import json,gzip,os,base64,math
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));A=ROOT+'/assets_src/mpfb/';SC=.102
V=[];UV=[];F={};cur=None
for l in open(A+'base.obj'):
    t=l.split()
    if not t:continue
    if t[0]=='v':V.append([float(x) for x in t[1:4]])
    elif t[0]=='vt':UV.append([float(x) for x in t[1:3]])
    elif t[0]=='g':cur=t[1]
    elif t[0]=='f':F.setdefault(cur,[]).append([tuple(int(y)-1 for y in x.split('/')[:2]) for x in t[1:]])
V=np.array(V);UV=np.array(UV)
def T(n,w):
    for l in gzip.open(A+n+'.target.gz','rt'):
        t=l.split()
        if len(t)==4 and t[0].isdigit():V[int(t[0])]+=w*np.array([float(x) for x in t[1:]])
# 精瘦、有肌肉的年輕男性
u='universal-male-young-';T('caucasian-male-young',1);T(u+'maxmuscle-averageweight',.385);T(u+'averagemuscle-minweight',.135);T(u+'maxmuscle-minweight',.165)
T('male-young-averagemuscle-averageweight-idealproportions',.25);T('male-young-maxmuscle-averageweight-idealproportions',.35)
V[:,1]-=V[:13380,1].min();V*=SC
JT={k[6:]:V[sorted({v for f in fs for v,_ in f})].mean(0) for k,fs in F.items() if k.startswith('joint-')}
# ---- 骨頭 ----
SIDE=['clav','sho','ua1','ua2','elH','fa1','fa2','hand']+[f'f{a}{b}' for a in range(1,6) for b in range(1,4)]+['hipH','th1','th2','knH','sh1','sh2','foot','toe']
# 臉部骨頭（表情用）：下顎、上下唇、上下眼皮、眉、嘴角、臉頰
FC={'jaw':'fcJaw','oris05':'fcTL','oris01':'fcBL'};FS={'orbicularis03':'fcLU','orbicularis04':'fcLD','oculi01':'fcBR','oris03':'fcTC','oris07':'fcBC','risorius03':'fcCH','levator05':'fcLV'}
FACE=[*FC.values()]+[b+'.'+s for s in 'FB' for b in FS.values()]
BONES=['pelvis','spA','spB','chest','nk1','nk2','head']+[b+'.'+s for s in 'FB' for b in SIDE]+FACE;BI={b:i for i,b in enumerate(BONES)}
def mapb(n):
    b,_,s=n.partition('.');S={'L':'.B','R':'.F','':''}[s]
    if b in FC:return FC[b]
    if b in FS:return FS[b]+S
    if b in('root','pelvis'):return 'pelvis'
    if b in('spine05','spine04'):return 'spA'
    if b=='spine03':return 'spB'
    if b in('spine02','spine01','breast'):return 'chest'
    if b in('neck01','neck02'):return 'nk1'
    if b=='neck03':return 'nk2'
    m={'clavicle':'clav','shoulder01':'sho','upperarm01':'ua1','upperarm02':'ua2','lowerarm01':'fa1','lowerarm02':'fa2','wrist':'hand','upperleg01':'th1','upperleg02':'th2','lowerleg01':'sh1','lowerleg02':'sh2','foot':'foot'}
    if b in m:return m[b]+S
    if b.startswith('metacarpal'):return 'hand'+S
    if b.startswith('finger'):return 'f'+b[6]+b[8]+S
    if b.startswith('toe'):return 'toe'+S
    return 'head'
W=np.zeros((len(V),len(BONES)))
for n,l in json.load(open(A+'weights.default.json'))['weights'].items():
    k=BI[mapb(n)]
    for i,w in l:W[i,k]+=w
# ---- 網格 ----
body=[f for f in F['body']];nb=13380
W[:nb]/=np.maximum(W[:nb].sum(1,keepdims=True),1e-6)
nbr=[set() for _ in range(nb)]
for f in body:
    for a in range(len(f)):
        x,y=f[a][0],f[(a+1)%len(f)][0];nbr[x].add(y);nbr[y].add(x)
P=V[:nb].copy();HD=W[:nb,[BI['head']]+[BI[b] for b in FACE]].sum(1)  # 整顆頭（含臉骨）的權重
def para(p,a,b):d=b-a;return (p-a)@d/(d@d)
j=lambda s,n:JT[('r-' if s=='F' else 'l-')+n]
legs=np.zeros(nb);arms=np.zeros(nb);suit=np.full(nb,9.)
for s in 'FB':
    a=W[:,[BI[b+'.'+s] for b in SIDE if b not in('clav','sho','hipH','th1','th2','knH','sh1','sh2','foot','toe')]].sum(1)[:nb]
    g=W[:,[BI[b+'.'+s] for b in('th1','th2','sh1','sh2','foot','toe')]].sum(1)[:nb];arms+=a;legs+=g
    S,E,H,K=j(s,'shoulder'),j(s,'elbow'),j(s,'upper-leg'),j(s,'knee')
    q=a>.3;suit[q]=np.minimum(suit[q],(.60-para(P[q],S,E))*np.linalg.norm(E-S))
    q=g>.3;suit[q]=np.minimum(suit[q],(.70-para(P[q],H,K))*np.linalg.norm(K-H))
nk=JT['neck'];nrm=np.array([0,.93,.40]);nrm/=np.linalg.norm(nrm)
q=(arms<.3)&(legs<.3);suit[q]=np.minimum(suit[q],-((P[q]-nk-np.array([0,.010,0]))@nrm));suit[HD>.5]=np.minimum(suit[HD>.5],-.03)
tor=np.clip(1-arms-legs,0,1);hd=HD+W[:nb,BI['nk2']];tor[hd>.5]=0
# 防寒衣蓋住的地方抹平（肚臍、乳頭、臀溝）
k=np.clip((suit-.01)/.03,0,1)*np.clip(.25+tor,0,1)
NB=[np.fromiter(x,int) if x else np.array([i]) for i,x in enumerate(nbr)]
for it in range(14):
    for lam in(.55,-.50 if it<11 else -.35):
        m=np.array([P[x].mean(0) for x in NB]);P+=(m-P)*(lam*k)[:,None]
# 半角骨：關節附近的權重改給半角骨，深蹲時不會塌
for s in 'FB':
    for A1,B1,HB in((['ua2'],['fa1'],'elH'),(['th2'],['sh1'],'knH'),(['*'],['th1'],'hipH')):
        a=[BI['pelvis'],BI['spA']] if A1==['*'] else [BI[x+'.'+s] for x in A1];b=[BI[x+'.'+s] for x in B1];wa=W[:,a].sum(1);wb=W[:,b].sum(1);m=np.minimum(wa,wb)
        W[:,a]*=(1-m/np.maximum(wa,1e-9))[:,None];W[:,b]*=(1-m/np.maximum(wb,1e-9))[:,None];W[:,BI[HB+'.'+s]]+=2*m
# 頂點表：身體 0、眼睛 1、腳繩束帶 2
verts=[];ix=[];seen={}
pos=[*P];mat=[0]*nb;wt=[*W[:nb]];su=[*suit];tr=[*tor];uvx=list(UV)
def tri(f,flip=False):
    q=[]
    for c in f:
        if c not in seen:seen[c]=len(verts);verts.append(c)
        q.append(seen[c])
    for i in range(1,len(q)-1):ix.extend((q[0],q[i],q[i+1]))
mouth=JT['mouth']
for f in body:tri(f)
def extra(vs,m,b):
    o=len(pos)
    for v in vs:
        pos.append(v);mat.append(m);w=np.zeros(len(BONES));w[BI[b]]=1;wt.append(w);su.append(-1);tr.append(0)
    return o
for g in('helper-l-eye','helper-r-eye'):
    c=JT[g[7]+'-eye'];ids=sorted({v for f in F[g] for v,_ in f});r=np.linalg.norm(V[ids]-c,axis=1);print(g,'半徑',r.min(),r.max(),'中心',V[ids].mean(0),c)
    c=V[ids].mean(0)if False else (V[ids].min(0)+V[ids].max(0))/2;R=float(np.median(np.linalg.norm(V[ids]-c,axis=1)));JT[g[7]+'-eyeball']=c;JT['R'+g[7]]=np.array([R])
    vs=[];N,M=20,14
    for a in range(M+1):
        t=a/M*math.pi*.62
        for b in range(N):p=b/N*2*math.pi;vs.append(c+R*np.array([math.sin(t)*math.cos(p),math.sin(t)*math.sin(p),math.cos(t)]))
    o=extra(vs,1,'head')
    for a in range(M):
        for b in range(N):tri([(o+a*N+b,0),(o+a*N+(b+1)%N,0),(o+(a+1)*N+(b+1)%N,0),(o+(a+1)*N+b,0)][::-1])
# 牙齒 3：上排跟頭、下排跟下顎
for g,b in(('helper-upper-teeth','head'),('helper-lower-teeth','fcJaw')):
    ids=sorted({v for f in F[g] for v,_ in f});o=extra([V[i] for i in ids],3,b);mp={v:o+k for k,v in enumerate(ids)}
    for f in F[g]:tri([(mp[v],0) for v,_ in f])
# 束帶：貼著後腳踝的截面
an,kn=j('B','ankle'),j('B','knee');ax=(kn-an)/np.linalg.norm(kn-an);e1=np.cross(ax,[0,0,1.]);e1/=np.linalg.norm(e1);e2=np.cross(e1,ax);N=32;c0=an+ax*.045
lg=P[W[:nb,BI['sh2.B']]>.5];d=lg-c0;h=d@ax;lg=d[abs(h)<.03];ang=np.arctan2(lg@e2,lg@e1);rad=np.hypot(lg@e2,lg@e1)
pr=[(-.022,.0005),(-.021,.005),(-.012,.0075),(.012,.0075),(.021,.005),(.022,.0005)];vs=[]
for y,o in pr:
    for b in range(N):
        t=b/N*2*math.pi-math.pi;w=np.exp(-((np.angle(np.exp(1j*(ang-t))))/.35)**2);r=(w*rad).sum()/w.sum()+o+.001;vs.append(c0+ax*y+(e1*math.cos(t)+e2*math.sin(t))*r)
o=extra(vs,2,'sh2.B')
for a in range(len(pr)-1):
    for b in range(N):tri([(o+a*N+b,0),(o+a*N+(b+1)%N,0),(o+(a+1)*N+(b+1)%N,0),(o+(a+1)*N+b,0)])
pos=np.array(pos);ix=np.array(ix).reshape(-1,3);vi=np.array([v for v,_ in verts]);uv=np.array([uvx[t] for _,t in verts])
# 朝外的法線
n=np.zeros_like(pos);a,b,c=(pos[vi[ix[:,i]]] for i in range(3));fn=np.cross(b-a,c-a)
for i in range(3):np.add.at(n,vi[ix[:,i]],fn)
n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
m_=np.array(mat);
for i in(1,2):
    q=m_==i;ce=pos[q].mean(0) if i==2 else None
    if i==2:s=((n[q]*(pos[q]-ce)).sum(1)).mean()
    else:s=n[q][:,2].mean()
    print('材質',i,'法線方向',s)
    if s<0:
        n[q]*=-1;t=m_[vi[ix[:,0]]]==i;ix[t]=ix[t][:,::-1]
# 靜態遮蔽
bvh=BVHTree.FromPolygons([Vector(p) for p in pos],[tuple(vi[t]) for t in ix]);rng=np.random.default_rng(3);D=rng.normal(size=(56,3));D/=np.linalg.norm(D,axis=1,keepdims=True);ao=np.ones(len(pos))
for i in range(len(pos)):
    d=D+n[i]*1.02;d/=np.linalg.norm(d,axis=1,keepdims=True);o=Vector(pos[i]+n[i]*.0012);hit=0
    for e in d:
        r=bvh.ray_cast(o,Vector(e),.16)
        if r[0] is not None:hit+=1-r[3]/.16
    ao[i]=1-hit/len(d)
ao[m_==1]=1;ao[m_==3]=.55
# 四個權重、量化
Wt=np.array(wt);top=np.argsort(-Wt,1)[:,:4];tw=np.take_along_axis(Wt,top,1);tw/=tw.sum(1,keepdims=True);q=np.floor(tw*255+.5).astype(int);q[:,0]+=255-q.sum(1)
lo,hi=pos.min(0),pos.max(0);b64=lambda x:base64.b64encode(x.tobytes()).decode()
N=len(vi);buf=np.zeros(N,dtype=[('p','<u2',3),('m','<u2'),('n','i1',4),('uv','<u2',2),('b','u1',4),('w','u1',4)])
buf['p']=np.round((pos[vi]-lo)/(hi-lo)*65535);buf['m']=m_[vi];buf['n'][:,:3]=np.round(n[vi]*127);buf['n'][:,3]=np.round(np.clip(np.array(su)[vi]/.06,-1,1)*127)
buf['uv']=np.round(np.clip(uv,0,1)*65535);buf['b']=top[vi];buf['w']=q[vi];ex=np.stack([np.round(ao[vi]*255),np.round(np.array(tr)[vi]*255)],1).astype('u1')
# 頭皮橢球（頭髮長在上面）
eye=(JT['l-eyeball']+JT['r-eyeball'])/2;J4=eye-np.array([0,.0095,.0755]);h=P[HD>.9]-J4
ears=abs(h[:,0])>.078;s=h[(~ears)&(h[:,1]>.0)&((h[:,2]<.02)|(h[:,1]>.075))]
s=s[np.linalg.norm(s,axis=1)>.07];best=None
M=np.stack([s[:,0]**2,s[:,1]**2,s[:,2]**2,s[:,1],s[:,2]],1);x=np.linalg.lstsq(M,np.ones(len(s)),rcond=None)[0];cy,cz=-x[3]/(2*x[1]),-x[4]/(2*x[2]);K=1+x[1]*cy**2+x[2]*cz**2;HR=np.sqrt(K/x[:3])
print('頭皮橢球 中心',cy,cz,'半徑',HR,'誤差',np.abs(np.linalg.norm((s-[0,cy,cz])/HR,axis=1)-1).mean())
JT['J4']=J4;out=dict(n=N,ni=ix.size,lo=lo.round(6).tolist(),hi=hi.round(6).tolist(),bones=BONES,J={k:np.round(v,5).tolist() for k,v in JT.items()},hc=[round(float(cy),4),round(float(cz),4)],hr=[round(float(x),4) for x in HR],v=b64(buf),x=b64(ex),i=b64(ix.astype('<u2')))
import subprocess
tex=ROOT+'/assets_src/skin.webp';subprocess.run(['ffmpeg','-loglevel','error','-y','-i',ROOT+'/assets_src/pack/x/skins/young_caucasian_male/young_lightskinned_male_diffuse.png','-q:v','82',tex],check=True)
out['tex']='data:image/webp;base64,'+base64.b64encode(open(tex,'rb').read()).decode()
open(ROOT+'/game/js/bodydata.js','w').write('// 由 tools/build_body.py 產生；素材為 MakeHuman／MPFB2（CC0），見 ASSETS.md\nconst BODY='+json.dumps(out,separators=(',',':'))+';\n')
print('頂點',N,'三角形',len(ix),'檔案 MB',os.path.getsize(ROOT+'/game/js/bodydata.js')/1e6)
g=lambda a,b:round(float(np.linalg.norm(JT[a]-JT[b])),4)
print('TH',g('r-upper-leg','r-knee'),'CA',g('r-knee','r-ankle'),'UA',g('r-shoulder','r-elbow'),'FA',g('r-elbow','r-hand'));print('肩',JT['r-shoulder'],'髖',JT['r-upper-leg'],'頸',JT['neck'],'J4',J4,'踝',JT['r-ankle'],'骨盆',JT['pelvis'])

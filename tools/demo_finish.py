# 疊上片名與得分字樣、配音、編碼：python3 tools/demo_finish.py <影格資料夾> <輸出.mp4>
import os,sys,json,subprocess
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageFont,ImageFilter
d,out=sys.argv[1:3]
F=lambda w,s:ImageFont.truetype(subprocess.check_output(['fc-match','-f','%{file}|%{index}','Noto Sans CJK TC:'+w],text=True).split('|')[0],s,index=int(subprocess.check_output(['fc-match','-f','%{index}','Noto Sans CJK TC:'+w],text=True)))
fr=[];pops=[];off=0;order=json.load(open(d+'/order.json'))
for n in order:
    j=json.load(open(f'{d}/{n}.json'));fr+=[f'{d}/{n}_{i:04d}.jpg' for i in range(j['frames'])]
    pops+=[(off+p[0],off+j['frames'],p[1].replace(' ・','・'),p[2],p[3]) for p in j['pops'] if p[0]>=0 and p[1]!='浪唇反彈'];off+=j['frames']
C2=order[0].startswith('c1')  # 第二版：預設不放片名；環境變數 END=1 才在最後加黑底片名
END=C2 and os.environ.get('END')=='1'
if C2:pops=[p for p in pops if p[4]=='big'];fr+=[None]*120 if END else []
N=len(fr);W,H=Image.open(fr[0]).size;Y=240 if H>W else 0  # 直式往下移，避開社群介面
last=off-json.load(open(f'{d}/{order[-1]}.json'))['frames']
def layer(items):
    a=Image.new('L',(W,H));c=Image.new('RGB',(W,H),'white');D=ImageDraw.Draw(a);E=ImageDraw.Draw(c)
    for t,f,y,col in items:
        w=D.textlength(t,font=f);D.text(((W-w)/2,y),t,font=f,fill=255);E.rectangle((0,y,W,y+f.size*1.4),fill=col)
    return c,a,a.filter(ImageFilter.GaussianBlur(9)).point(lambda v:min(255,int(v*1.1)))
def comp(im,L,k,dy=0):
    c,a,s=L
    if dy:a=a.transform(a.size,Image.AFFINE,(1,0,0,0,1,-dy));s=s.transform(s.size,Image.AFFINE,(1,0,0,0,1,-dy));c=c.transform(c.size,Image.AFFINE,(1,0,0,0,1,-dy))
    im.paste((0,28,46),(0,0),s.point(lambda v:int(v*.62*k)));im.paste(c,(0,0),a.point(lambda v:int(v*k)))
T1=layer([('巨浪',F('bold',190),70+Y,'white')]);T2=layer([('巨浪',F('bold',130),50+Y,'white')])
T3=layer([('巨浪',F('bold',200),H//2-150,'white')])
P=[(a,b,layer([(t,F('bold',72 if c=='big' else 58),150+Y,'white')]+([(s,F('medium',36),250+Y,'#ffd48a')] if s else []))) for a,b,t,s,c in pops]
r=lambda x,a,b:max(0,min(1,(x-a)/(b-a)))
def one(i):
    if fr[i] is None:
        im=Image.new('RGB',(W,H));comp(im,T3,r(i,off+12,off+40)*(1-r(i,N-30,N-3)));return im.tobytes()
    im=Image.open(fr[i]).convert('RGB');assert im.size==(W,H),(fr[i],im.size)
    k=r(i,20,50)*(1-r(i,130,160))
    if k and not C2:comp(im,T1,k)
    for a,b,L in P:
        if a<=i<min(b,a+126):comp(im,L,r(i,a-1,a+11)*(1-r(i,a+96,a+126)),int(16*(1-r(i,a,a+12))))
    k=r(i,last+50,last+85)
    if k and not C2:comp(im,T2,k)
    f=r(i,-1,18)*(1 if END else 1-r(i,N-40,N-4))
    return (im if f>=1 else Image.eval(im,lambda v:int(v*f))).tobytes()
m=subprocess.run(['ffmpeg','-hide_banner','-i',d+'/audio.wav','-af','loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr;m=json.loads(m[m.rindex('{'):m.rindex('}')+1])
af=f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,afade=t=in:d=0.4,afade=t=out:st={N/60-(2.0 if END else 1.1)}:d={2.0 if END else 1.1},aresample=48000"
q=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','60','-i','-','-i',d+'/audio.wav','-af',af,'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','medium','-crf','22','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],stdin=subprocess.PIPE)
with ThreadPoolExecutor(8) as ex:
    for s in range(0,N,32):
        for b in ex.map(one,range(s,min(N,s+32))):q.stdin.write(b)
q.stdin.close();print('影格',N,'結束碼',q.wait())

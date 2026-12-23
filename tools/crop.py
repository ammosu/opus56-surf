import sys
from PIL import Image
o,*a=sys.argv[1:]
ims=[]
for s in a:
    f,x,y,w=s.split(':');x,y,w=int(x),int(y),int(w);ims.append(Image.open('shots/lab/'+f+'.png').convert('RGB').crop((x,y,x+w,y+w)).resize((640,640),3))
W=Image.new('RGB',(640*min(3,len(ims)),640*((len(ims)+2)//3)))
for i,m in enumerate(ims):W.paste(m,(i%3*640,i//3*640))
W.save(o)

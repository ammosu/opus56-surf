# python3 tools/strip.py 輸出 每列張數 縮圖邊長 檔名...
import sys
from PIL import Image
o,c,s,*n=sys.argv[1:];c=int(c);s=int(s);r=(len(n)+c-1)//c
W=Image.new('RGB',(c*s,r*s))
for i,f in enumerate(n):
    im=Image.open('shots/lab/'+f+'.png').convert('RGB').resize((s,s),3);W.paste(im,(i%c*s,i//c*s))
W.save(o)

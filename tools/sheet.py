import sys
from PIL import Image
o,*n=sys.argv[1:];W=Image.new('RGB',(1920,540*((len(n)+1)//2)))
for i,f in enumerate(n):W.paste(Image.open('shots/'+f+'.png').convert('RGB').resize((960,540),3),(960*(i%2),540*(i//2)))
W.save(o)

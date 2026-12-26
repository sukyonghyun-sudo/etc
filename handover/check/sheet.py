import sys; from PIL import Image
out,c,w,*L=sys.argv[1:]; c=int(c); w=int(w); I=[Image.open(f).convert('RGB') for f in L]; h=int(I[0].height*w/I[0].width); O=Image.new('RGB',(w*c,h*-(-len(I)//c)))
for i,x in enumerate(I): O.paste(x.resize((w,h),Image.LANCZOS),((i%c)*w,(i//c)*h))
O.save(out,quality=90)

# Usage (needs Pillow, numpy, scipy, imagequant): python tools/sigil_sizes.py <master png> assets/images/ pal
# Make every sigil size the site uses from one master (1100 x 1132, transparent).
import sys; from PIL import Image; import numpy as np; from scipy import ndimage as nd
src,out,mode=sys.argv[1],sys.argv[2],sys.argv[3]   # mode: pal (256 colours, no dither) | rgba
im=Image.open(src).convert('RGBA'); w,h=im.size
def save(x,n):
    if n.endswith('.webp'):   # same 256 colours, kept exactly: a lossless WebP is lighter than the PNG
        import imagequant
        q=imagequant.quantize_pil_image(x,dithering_level=1.0,max_quality=95,min_quality=0) if mode=='pal' else x
        q.convert('RGBA').save(out+n,lossless=True,exact=True,quality=100,method=6)
    elif n.endswith('84.png') or mode=='rgba': x.save(out+n,optimize=True)
    else:
        import imagequant   # libimagequant: smooth glow at 256 colours, no visible grain
        imagequant.quantize_pil_image(x,dithering_level=1.0,max_quality=95,min_quality=0).save(out+n,optimize=True)
for Wd,n in [(1100,'sigil.webp'),(900,'sigil-900.webp'),(720,'sigil-720.webp'),(84,'sigil-small-84.png')]:
    save(im if Wd==w else im.resize((Wd,round(h*Wd/w)),Image.LANCZOS),n)
icon=im   # the live icons are the plain sigil, no backing
for S_,n in [(48,'favicon-48.png'),(192,'favicon-192.png'),(180,'apple-touch-icon.png')]:
    s=icon.copy(); s.thumbnail((S_,S_),Image.LANCZOS); c=Image.new('RGBA',(S_,S_),(0,0,0,0)); c.paste(s,((S_-s.width)//2,(S_-s.height)//2)); c.save(out+n,optimize=True)

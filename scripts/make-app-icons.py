"""Rasterize the exact approved Forward Fold favicon paths into opaque app icons.
No external assets. Pillow supersampling gives stable, vector-sharp edges.
"""
from pathlib import Path
import re, xml.etree.ElementTree as ET
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[1]
svg=ET.parse(ROOT/'assets/identity/favicon.svg').getroot()
ns='{http://www.w3.org/2000/svg}'
background=svg.find(ns+'rect').get('fill')
paths=[(p.get('d'),p.get('fill')) for p in svg.iter(ns+'path')]
assert len(paths)==2 and background=='#151515'

def polygon(d):
    tokens=re.findall(r'[MHVLZ]|[-+]?\d+(?:\.\d+)?',d);out=[];i=0;x=y=0
    while i<len(tokens):
        c=tokens[i];i+=1
        if c in ('M','L'):x,y=map(float,tokens[i:i+2]);i+=2
        elif c=='H':x=float(tokens[i]);i+=1
        elif c=='V':y=float(tokens[i]);i+=1
        elif c=='Z':break
        else:raise ValueError(f'Unexpected source command {c}')
        out.append((x,y))
    return out

def icon(size,filename,scale):
    # Source mark uses a 193 x 184 viewBox. Use true optical center and keep
    # full opaque square background; the operating system applies its mask.
    n=size*3;im=Image.new('RGB',(n,n),background);draw=ImageDraw.Draw(im)
    for d,fill in paths:
        draw.polygon([(n/2+(x-96.5)*scale*n/192,n/2+(y-92)*scale*n/192) for x,y in polygon(d)],fill=fill)
    im.resize((size,size),Image.Resampling.LANCZOS).save(filename,optimize=True)

public=ROOT/'public';icons=public/'app-icons';icons.mkdir(exist_ok=True)
icon(180,public/'apple-touch-icon.png',.77)
for size in (192,512,1024):
    icon(size,icons/f'forward-fold-{size}.png',.77)
    icon(size,icons/f'forward-fold-maskable-{size}.png',.68)

# Preview animation uses the exact two original approved paths and colours.
frame,accent=paths
(icons/'forward-fold-animated.svg').write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 192 192" role="img" aria-label="Gurzant Singh animated Forward Fold app logo">
<title>Forward Fold — animated app launch preview</title>
<style>
.frame{{animation:frame-in .38s cubic-bezier(.2,.8,.2,1) both}}
.fold{{animation:fold-in .42s .12s cubic-bezier(.2,.8,.2,1) both}}
@keyframes frame-in{{from{{opacity:0;transform:translateX(-12px)}}to{{opacity:1;transform:translateX(0)}}}}
@keyframes fold-in{{from{{opacity:0;transform:translate(17px,-13px)}}to{{opacity:1;transform:translate(0,0)}}}}
@media(prefers-reduced-motion:reduce){{.frame,.fold{{animation:none!important}}}}
</style>
<rect width="192" height="192" fill="{background}"/>
<g transform="translate({96-96.5*.77:.5f} {96-92*.77:.5f}) scale(.77)">
<g class="frame"><path fill="{frame[1]}" d="{frame[0]}"/></g>
<g class="fold"><path fill="{accent[1]}" fill-rule="evenodd" d="{accent[0]}"/></g>
</g></svg>\n''')

#!/usr/bin/env python3
"""Offline audit of the built portfolio's own local illustrations and silent video.
Usage: python3 scripts/verify-portfolio-media.py dist
Requires Pillow, ffmpeg and ffprobe. No fetches, originals or re-encoded files.
"""
import json
import re
import struct
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse
from PIL import Image

class Media(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = []
    def handle_starttag(self, tag, attrs):
        if tag in ('img', 'video'):
            self.items.append((tag, dict(attrs)))

root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
assert (root/'work/index.html').is_file() and (root/'folio').is_dir(), 'Build first or supply its output directory.'
def asset(page, url):
    link = urlparse(urljoin('/'+page.relative_to(root).as_posix(), url))
    assert not link.scheme and not link.netloc, 'Not a local campaign media URL: '+url
    path=(root/unquote(link.path).lstrip('/')).resolve()
    assert path.is_relative_to(root) and path.is_file(), 'Missing bundle file: '+url
    return path
videos, raster = {}, set()
for page in [root/'index.html',root/'work/index.html',root/'about/index.html',root/'blog/index.html',*sorted((root/'projects').glob('*/index.html'))]:
    parsed=Media();parsed.feed(page.read_text())
    for tag, a in parsed.items:
        src=a.get('src')
        if not src or src.startswith('data:'): continue
        path=asset(page,src)
        if tag=='video':
            assert 'autoplay' not in a and 'muted' in a and 'playsinline' in a and a.get('preload')=='none'
            size=(int(a['width']),int(a['height']))
            poster=asset(page,a['poster'])
            videos[path]=(size,poster);raster.add(poster)
        elif path.suffix.lower() in ('.png','.webp','.jpg','.jpeg'): raster.add(path)
for path in raster:
    with Image.open(path) as img:
        img.load()
        assert min(img.size)>0, path
report=[]
assert len(videos)==12, len(videos)
for path,(size,poster) in sorted(videos.items()):
    desc=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name,width,height,pix_fmt,nb_frames:format=duration','-of','json',str(path)]))
    tracks=desc['streams'];assert len(tracks)==1 and tracks[0]['codec_type']=='video', f'Expected one silent video stream: {path.name}'
    v=tracks[0];assert v['codec_name']=='h264' and v['pix_fmt']=='yuv420p';assert size==(v['width'],v['height'])
    with Image.open(poster) as img:
        w,h=img.size;assert w*size[1]==h*size[0], f'Wrong poster aspect for {path.name}'
    # Actual atom headers, not a substring which might occur inside compressed data.
    atoms=[]
    with path.open('rb') as f:
        while True:
            hdr=f.read(8)
            if not hdr:break
            length,tag=struct.unpack('>I4s',hdr)
            if length==0:atoms.append(tag);break
            if length==1:
                length=struct.unpack('>Q',f.read(8))[0]; overhead=16
            else:overhead=8
            assert length>=overhead
            atoms.append(tag);f.seek(length-overhead,1)
    assert atoms.index(b'moov')<atoms.index(b'mdat'), f'Not fast-start: {path.name}'
    result=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-v','error','-xerror','-threads','1','-i',str(path),'-map','0:v:0','-an','-f','null','-','-progress','pipe:1'],check=True,capture_output=True,text=True)
    counts=re.findall(r'^frame=(\d+)$',result.stdout,re.M);assert counts and int(counts[-1])==int(v['nb_frames']), path.name
    report.append({'file':path.name,'pixels':size,'seconds':float(desc['format']['duration']),'decoded_frames':int(counts[-1])})
assert not [p for p in root.rglob('*') if p.is_file() and p.suffix.lower() in ('.mp3','.ogg','.oga','.m4a','.wav')], 'public build must not ship recordings'
print(json.dumps({'cpu_decode_only':True,'local_rasters_decoded':len(raster),'silent_video_count':len(report),'decoded_frames':sum(r['decoded_frames'] for r in report),'all_fast_start':True,'all_poster_aspects_match':True,'bundled_music_files':0,'clips':report},indent=2))

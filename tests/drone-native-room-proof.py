"""Actual authored room mesh native OpenGL ES preview (optional; not browser FPS)."""
import ctypes as C
import ctypes.util
import os
import json
from pathlib import Path
import sys
import base64
from PIL import ImageDraw, ImageFont
import numpy as np
from PIL import Image

def lib(name): return C.CDLL(ctypes.util.find_library(name))
def fn(lib,name,ret,*args):
    f=getattr(lib,name);f.argtypes=list(args);f.restype=ret;return f
P,I,U,F,B,CP=C.c_void_p,C.c_int,C.c_uint,C.c_float,C.c_ubyte,C.c_char_p
ip=C.POINTER(I)
def ints(*a): return (I*len(a))(*a)
def cp_ptr(a): return C.c_void_p(a.ctypes.data)
def check(value,msg):
    if not value: raise RuntimeError(msg)
path=Path(sys.argv[1])
d=json.loads((path/'rooms.json').read_text())
os.environ.setdefault('EGL_PLATFORM','surfaceless')
os.environ.setdefault('MESA_SHADER_CACHE_DISABLE','true')
e=lib('EGL');g=lib('GLESv2')
display=fn(e,'eglGetDisplay',P,P)(None);major,minor=I(),I()
check(fn(e,'eglInitialize',U,P,ip,ip)(display,C.byref(major),C.byref(minor)),'Could not initialize EGL')
check(fn(e,'eglBindAPI',U,U)(0x30A0),'No ES API')
cfg,num=P(),I()
check(fn(e,'eglChooseConfig',U,P,ip,C.POINTER(P),I,ip)(display,ints(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038),C.byref(cfg),1,C.byref(num)) and num.value,'No ES3 pbuffer')
width,height=960,600
surf=fn(e,'eglCreatePbufferSurface',P,P,P,ip)(display,cfg,ints(0x3057,width,0x3056,height,0x3038))
ctx=fn(e,'eglCreateContext',P,P,P,P,ip)(display,cfg,None,ints(0x3098,3,0x3038))
check(surf and ctx and fn(e,'eglMakeCurrent',U,P,P,P,P)(display,surf,surf,ctx),'No current ES3 context')
sget=fn(g,'glGetString',CP,U);print('Native driver:',sget(0x1F01).decode(),sget(0x1F02).decode(),flush=True)
create_shader=fn(g,'glCreateShader',U,U);compile_=fn(g,'glCompileShader',None,U);source=fn(g,'glShaderSource',None,U,I,C.POINTER(CP),ip)
def status(kind,handle,flag):
    v=I();fn(g,'glGet'+kind+'iv',None,U,U,ip)(handle,flag,C.byref(v))
    if not v.value:
        b=C.create_string_buffer(65536);fn(g,'glGet'+kind+'InfoLog',None,U,I,ip,P)(handle,len(b),None,b)
        raise AssertionError(f'{kind} {handle}: {b.value.decode()}')
def no_error(stage):
    err=fn(g,'glGetError',U)();check(err==0,f'{stage} GL error {hex(err)}')
programs={}
for name in d['shaders']:
    program=fn(g,'glCreateProgram',U)();shaders=[]
    for suffix,t in [('vert',0x8B31),('frag',0x8B30)]:
        sh=create_shader(t);txt=CP((path/(name+'.'+suffix)).read_bytes());source(sh,1,C.pointer(txt),None);compile_(sh);status('Shader',sh,0x8B81)
        fn(g,'glAttachShader',None,U,U)(program,sh);shaders.append(sh)
    fn(g,'glLinkProgram',None,U)(program);status('Program',program,0x8B82);programs[name]=program
    for sh in shaders:fn(g,'glDeleteShader',None,U)(sh)
    print('linked',name,flush=True)
loc=fn(g,'glGetUniformLocation',I,U,CP)
p=0
def at(n):return loc(p,n.encode())
def ul(n,v):fn(g,'glUniform1f',None,I,F)(at(n),v)
def ui(n,v):fn(g,'glUniform1i',None,I,I)(at(n),v)
def v3(n,v):fn(g,'glUniform3f',None,I,F,F,F)(at(n),*v)
def matrix(n,k,v):
    arr=np.asarray(v,np.float32);fn(g,f'glUniformMatrix{k}fv',None,I,I,B,P)(at(n),1,0,cp_ptr(arr))
def decoded(s,dtype):return np.frombuffer(base64.b64decode(s),dtype)
textureIds={}
fontPath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
for id,row in d['textures'].items():
    w,h=row['width'],row['height']
    if 'path' in row:im=Image.open(row['path']).convert('RGBA')
    elif 'pixels' in row:im=Image.frombytes('RGBA',(w,h),base64.b64decode(row['pixels']))
    else:
        im=Image.new('RGBA',(w,h),'#0000');ctx=ImageDraw.Draw(im)
        for tag,fill,*args in row['commands']:
            if tag=='rect':
                x,y,a,b=args;ctx.rectangle([x,y,x+a,y+b],fill=fill)
            else:
                font,align,baseline,text,x,y,*maxwidth=args
                size=int(font.split('px')[0].split()[-1]);ft=ImageFont.truetype(fontPath,size)
                if maxwidth:
                    avail=maxwidth[0];bound=ctx.textlength(text,font=ft)
                    if bound>avail:ft=ImageFont.truetype(fontPath,max(10,int(size*avail/bound)))
                ctx.text((x,y),text,fill=fill,font=ft,anchor='mm')
    a=np.ascontiguousarray(np.flipud(np.asarray(im)))
    t=U();fn(g,'glActiveTexture',None,U)(0x84C0);fn(g,'glGenTextures',None,I,C.POINTER(U))(1,C.byref(t));fn(g,'glBindTexture',None,U,U)(0x0DE1,t)
    fn(g,'glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8C43 if row['srgb'] else 0x8058,im.width,im.height,0,0x1908,0x1401,cp_ptr(a))
    for k,v in [(0x2800,0x2601),(0x2801,0x2703),(0x2802,0x2901),(0x2803,0x2901)]:fn(g,'glTexParameteri',None,U,U,I)(0x0DE1,k,v)
    fn(g,'glGenerateMipmap',None,U)(0x0DE1);textureIds[id]=t
no_error('textures')
def ident(k): return np.eye(k,dtype=np.float32).flatten()
def buffer(target,arr):
    b=U();fn(g,'glGenBuffers',None,I,C.POINTER(U))(1,C.byref(b));fn(g,'glBindBuffer',None,U,U)(target,b)
    fn(g,'glBufferData',None,U,C.c_ssize_t,P,U)(target,arr.nbytes,cp_ptr(arr),0x88E4);return b
fn(g,'glViewport',None,I,I,I,I)(0,0,width,height);fn(g,'glEnable',None,U)(0x0B71)
for room in d['rooms']:
    bg=np.array(room['background']);bg=np.where(bg<.0031308,bg*12.92,1.055*np.power(bg,1/2.4)-.055)
    fn(g,'glClearColor',None,F,F,F,F)(*bg,1);fn(g,'glClear',None,U)(0x4000|0x0100)
    for item in sorted(room['items'],key=lambda o:(o['transparent'],-o['distance'] if o['transparent'] else o['distance'])):
        p=programs[item['shader']];fn(g,'glUseProgram',None,U)(p)
        if item['side']==2:fn(g,'glDisable',None,U)(0x0B44)
        else:fn(g,'glEnable',None,U)(0x0B44);fn(g,'glCullFace',None,U)(0x0405 if item['side']==0 else 0x0404)
        if item['transparent']:
            fn(g,'glEnable',None,U)(0x0BE2);fn(g,'glBlendFunc',None,U,U)(0x0302,0x0303)
        else:fn(g,'glDisable',None,U)(0x0BE2)
        matrix('modelMatrix',4,ident(4));matrix('viewMatrix',4,room['view']);matrix('modelViewMatrix',4,room['view']);matrix('projectionMatrix',4,room['projection'])
        matrix('normalMatrix',3,np.array(room['view']).reshape(4,4)[:3,:3].flatten())
        v3('cameraPosition',room['camera']);v3('diffuse',item['color']);v3('emissive',item['emissive']);ul('roughness',item['roughness']);ul('metalness',item['metalness']);ul('opacity',item['opacity']);ul('toneMappingExposure',1.08)
        if item['texture']:
            matrix('mapTransform',3,item['transform']);fn(g,'glActiveTexture',None,U)(0x84C0);fn(g,'glBindTexture',None,U,U)(0x0DE1,textureIds[item['texture']]);ui('map',0)
        v3('ambientLightColor',[0,0,0])
        for i,spot in enumerate(room['spot']):
            h=f'spotLights[{i}].';v3(h+'position',spot['position']);v3(h+'direction',spot['direction']);v3(h+'color',spot['color']);ul(h+'distance',spot['distance']);ul(h+'decay',spot['decay']);ul(h+'coneCos',spot['coneCos']);ul(h+'penumbraCos',spot['penumbraCos'])
        hemi=room['hemi'];v3('hemisphereLights[0].direction',hemi['direction']);v3('hemisphereLights[0].skyColor',hemi['sky']);v3('hemisphereLights[0].groundColor',hemi['ground'])
        vao=U();fn(g,'glGenVertexArrays',None,I,C.POINTER(U))(1,C.byref(vao));fn(g,'glBindVertexArray',None,U)(vao);owned=[]
        for attr,n,data in [('position',3,item['position']),('normal',3,item['normal']),('uv',2,item['uv']),('color',3,item['colorArray'])]:
            idx=fn(g,'glGetAttribLocation',I,U,CP)(p,attr.encode())
            if idx<0 or data is None:continue
            arr=decoded(data,np.float32);owned.append(buffer(0x8892,arr));fn(g,'glVertexAttribPointer',None,U,I,U,B,I,P)(idx,n,0x1406,0,0,None);fn(g,'glEnableVertexAttribArray',None,U)(idx)
        if item['index']:owned.append(buffer(0x8893,decoded(item['index'],np.uint32)));fn(g,'glDrawElements',None,U,I,U,P)(4,item['count'],0x1405,None)
        else:fn(g,'glDrawArrays',None,U,I,I)(4,0,item['count'])
        no_error(room['name']+' mesh draw')
        for b in owned:fn(g,'glDeleteBuffers',None,I,C.POINTER(U))(1,C.byref(b))
        fn(g,'glDeleteVertexArrays',None,I,C.POINTER(U))(1,C.byref(vao))
    pix=np.empty((height,width,4),np.uint8);fn(g,'glReadPixels',None,I,I,I,I,U,U,P)(0,0,width,height,0x1908,0x1401,cp_ptr(pix));no_error(room['name']+' readback')
    check(np.unique(pix[:,:,:3].reshape(-1,3),axis=0).shape[0]>500,'Unexpected blank room')
    Image.fromarray(np.flipud(pix)).convert('RGB').save(path/(room['name']+'.png'))
    print(room['name'],len(room['items']),'actual Three draw meshes rendered; no GL errors.')

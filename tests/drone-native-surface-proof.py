"""Optional offscreen GL ES check; stdlib + NumPy and Pillow. Not a WebGL/FPS test."""
import ctypes as C
import ctypes.util
import os
import json
from pathlib import Path
import sys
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
d=json.loads((path/'fixture.json').read_text())
os.environ.setdefault('EGL_PLATFORM','surfaceless')
os.environ.setdefault('MESA_SHADER_CACHE_DISABLE','true')
e=lib('EGL');g=lib('GLESv2')
display=fn(e,'eglGetDisplay',P,P)(None);major,minor=I(),I()
check(fn(e,'eglInitialize',U,P,ip,ip)(display,C.byref(major),C.byref(minor)),'Could not initialize EGL')
check(fn(e,'eglBindAPI',U,U)(0x30A0),'No ES API')
cfg,num=P(),I()
check(fn(e,'eglChooseConfig',U,P,ip,C.POINTER(P),I,ip)(display,ints(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,16,0x3038),C.byref(cfg),1,C.byref(num)) and num.value,'No ES3 pbuffer')
width,height=640,320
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
for name in d['programs']:
    program=fn(g,'glCreateProgram',U)();shaders=[]
    for suffix,t in [('vert',0x8B31),('frag',0x8B30)]:
        sh=create_shader(t);txt=CP((path/(name+'.'+suffix)).read_bytes());source(sh,1,C.pointer(txt),None);compile_(sh);status('Shader',sh,0x8B81)
        fn(g,'glAttachShader',None,U,U)(program,sh);shaders.append(sh)
    fn(g,'glLinkProgram',None,U)(program);status('Program',program,0x8B82);programs[name]=program
    for sh in shaders:fn(g,'glDeleteShader',None,U)(sh)
    print('linked',name,flush=True)
# Controlled isolated surface draw using the actual city's boulevard triangles,
# production CC0 texture bytes, Three PBR code, ACES, and two stationary lamps.
# This test deliberately does NOT claim an image of the interactive full scene.
no_error('link')
p=programs['road-pbr'];fn(g,'glUseProgram',None,U)(p)
loc=fn(g,'glGetUniformLocation',I,U,CP)
def at(n): return loc(p,n.encode())
def ul(n,val): fn(g,'glUniform1f',None,I,F)(at(n),val)
def ui(n,val): fn(g,'glUniform1i',None,I,I)(at(n),val)
def v3(n,val): fn(g,'glUniform3f',None,I,F,F,F)(at(n),*val)
def mat(n,size,val):
    arr=np.asarray(val,np.float32);fn(g,f'glUniformMatrix{size}fv',None,I,I,B,P)(at(n),1,0,cp_ptr(arr))
vao=U();fn(g,'glGenVertexArrays',None,I,C.POINTER(U))(1,C.byref(vao));fn(g,'glBindVertexArray',None,U)(vao)
def buffer(target,arr):
    b=U();fn(g,'glGenBuffers',None,I,C.POINTER(U))(1,C.byref(b));fn(g,'glBindBuffer',None,U,U)(target,b)
    fn(g,'glBufferData',None,U,C.c_ssize_t,P,U)(target,arr.nbytes,cp_ptr(arr),0x88E4)
for attr,key,n in [('position','position',3),('normal','normals',3),('uv','uv',2)]:
    idx=fn(g,'glGetAttribLocation',I,U,CP)(p,attr.encode());check(idx>=0,'missing '+attr)
    buffer(0x8892,np.array(d[key],np.float32));fn(g,'glVertexAttribPointer',None,U,I,U,B,I,P)(idx,n,0x1406,0,0,None);fn(g,'glEnableVertexAttribArray',None,U)(idx)
no_error('vbo')
inds=np.asarray(d['index'],dtype=np.uint32);buffer(0x8893,inds)
no_error('ibo')
for label,n,key in [('modelMatrix',4,'model'),('viewMatrix',4,'view'),('modelViewMatrix',4,'view'),('projectionMatrix',4,'projection'),('normalMatrix',3,'normal')]: mat(label,n,d[key])
no_error('matrices')
ident=np.eye(3,dtype=np.float32).flatten()
for n in ('mapTransform','aoMapTransform','normalMapTransform','roughnessMapTransform'):mat(n,3,ident)
no_error('uv')
v3('cameraPosition',d['eye']);v3('diffuse',[.665,.665,.665]);ul('metalness',0);ul('opacity',1);ul('aoMapIntensity',.53);ul('toneMappingExposure',1.08)
fn(g,'glUniform2f',None,I,F,F)(at('normalScale'),.60,.60)
no_error('base material')
ul('fogDensity',.0052);v3('fogColor',[.05,.078,.12]);v3('ambientLightColor',[0,0,0]);v3('directionalLights[0].direction',d['sun']);v3('hemisphereLights[0].direction',d['up'])
for i,point in enumerate(d['points']):
    pref=f'pointLights[{i}].';v3(pref+'position',point);v3(pref+'color',[28,21,13] if not i else [27,26,21]);ul(pref+'distance',13);ul(pref+'decay',2)
no_error('lights')
assets=Path(__file__).resolve().parents[1]/'assets/drone/avenue'
for i,(name,kind,srgb) in enumerate([('map','diff',True),('normalMap','normal',False),('roughnessMap','arm',False)]):
    a=np.ascontiguousarray(np.flipud(np.array(Image.open(assets/f'asphalt_{kind}_512.webp').convert('RGBA'))))
    tex=U();fn(g,'glActiveTexture',None,U)(0x84C0+i);fn(g,'glGenTextures',None,I,C.POINTER(U))(1,C.byref(tex));fn(g,'glBindTexture',None,U,U)(0x0DE1,tex)
    fn(g,'glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8C43 if srgb else 0x8058,a.shape[1],a.shape[0],0,0x1908,0x1401,cp_ptr(a))
    for key,val in [(0x2800,0x2601),(0x2801,0x2703),(0x2802,0x2901),(0x2803,0x2901)]:fn(g,'glTexParameteri',None,U,U,I)(0x0DE1,key,val)
    fn(g,'glGenerateMipmap',None,U)(0x0DE1);ui(name,i)
no_error('textures')
fn(g,'glViewport',None,I,I,I,I)(0,0,width,height)
fn(g,'glEnable',None,U)(0x0B44);fn(g,'glEnable',None,U)(0x0B71)
output={}
for view,wet,detail in [('dry',0,2),('rain',1,2),('rain-low',1,0)]:
    ul('uCityWet',wet);ul('uCityDetail',detail);ul('roughness',.32 if wet else .72)
    # Hold lighting, exposure, camera and texture set fixed for the dry/rain A/B.
    v3('directionalLights[0].color',[.29,.35,.46]);v3('hemisphereLights[0].skyColor',[.38,.48,.65]);v3('hemisphereLights[0].groundColor',[.13,.16,.21])
    no_error('material/draw')
    fn(g,'glClearColor',None,F,F,F,F)(0,0,0,0);fn(g,'glClear',None,U)(0x4000|0x0100)
    fn(g,'glDrawElements',None,U,I,U,P)(4,len(inds),0x1405,None)
    no_error('draw')
    pix=np.empty((height,width,4),np.uint8);fn(g,'glReadPixels',None,I,I,I,I,U,U,P)(0,0,width,height,0x1908,0x1401,cp_ptr(pix))
    no_error('read pixels '+view)
    output[view]=pix.copy();Image.fromarray(np.flipud(pix)).save(path/(view+'.png'))
m=output['rain'][:,:,3]>240;check(int(m.sum())>width*height//4,'surface not drawn')
x=output['dry'][m,:3].astype(int);y=output['rain'][m,:3].astype(int);lo=output['rain-low'][m,:3].astype(int)
check(np.abs(y-x).mean()>.55,'rain wetness not visible in actual draw');check(np.abs(y-lo).mean()>.2,'no visible difference between tiers')
print('Surface pixels:',int(m.sum()),'mean absolute dry/rain difference (8-bit RGB):',round(float(np.abs(y-x).mean()),2),'high/low:',round(float(np.abs(y-lo).mean()),2))
# Also render the production rain vertex shader itself: not just a CPU formula.
p=programs['rain-lines'];fn(g,'glUseProgram',None,U)(p)
v=U();fn(g,'glGenVertexArrays',None,I,C.POINTER(U))(1,C.byref(v));fn(g,'glBindVertexArray',None,U)(v)
seeds=np.asarray(d['rainSeeds'],np.float32);buffer(0x8892,seeds)
idx=fn(g,'glGetAttribLocation',I,U,CP)(p,b'position')
fn(g,'glVertexAttribPointer',None,U,I,U,B,I,P)(idx,3,0x1406,0,0,None);fn(g,'glEnableVertexAttribArray',None,U)(idx)
mat('modelViewMatrix',4,d['rainView']);mat('projectionMatrix',4,d['projection']);v3('diffuse',[.55,.78,.93]);ul('opacity',.37);ul('toneMappingExposure',1.08);ul('fogDensity',.0052);v3('fogColor',[.05,.078,.12])
wet_pixels=[]
for count,phase in [(480,0.),(480,.85),(1700,.85)]:
    ul('uAirRainFall',phase);fn(g,'glClear',None,U)(0x4000|0x0100);fn(g,'glDrawArrays',None,U,I,I)(1,0,count)
    pix=np.empty((height,width,4),np.uint8);fn(g,'glReadPixels',None,I,I,I,I,U,U,P)(0,0,width,height,0x1908,0x1401,cp_ptr(pix))
    no_error('rain render');wet_pixels.append(pix[:,:,3]>0)
check(wet_pixels[0].sum()>50 and np.any(wet_pixels[0]!=wet_pixels[1]),'rain in two frames did not move')
check(wet_pixels[2].sum()>wet_pixels[1].sum(),'High rain not denser than Low')
print('Rain pixels, Low held / advanced / High:',*[int(m.sum()) for m in wet_pixels])
print('PASS: native GLES compilation, linkage, boulevard materials and moving tiered rain. Not a browser screenshot, hardware FPS or full-city render.')

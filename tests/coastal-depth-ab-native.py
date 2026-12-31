"""Native offscreen GLES diagnostic for production-source terrain triangles.
Owner colours and reversed draw order quantify depth ties; not a full shader
render or physical iPhone measurement."""
import ctypes as C,ctypes.util,os,json,sys
from pathlib import Path
import numpy as np
from PIL import Image
P,I,U,F,B,CP=C.c_void_p,C.c_int,C.c_uint,C.c_float,C.c_ubyte,C.c_char_p
ip=C.POINTER(I)
ints=lambda *a:(I*len(a))(*a)
ptr=lambda a:P(a.ctypes.data)
def lib(n):return C.CDLL(ctypes.util.find_library(n))
def bind(l,n,r,*args):
 f=getattr(l,n);f.argtypes=list(args);f.restype=r;return f
def check(x,m):
 if not x:raise AssertionError(m)
path=Path(sys.argv[1]);d=json.loads((path/'fixture.json').read_text());w,h=d['width'],d['height']
os.environ.setdefault('EGL_PLATFORM','surfaceless');os.environ.setdefault('MESA_SHADER_CACHE_DISABLE','true')
e,g=lib('EGL'),lib('GLESv2')
E=lambda n,r,*a:bind(e,n,r,*a)
G=lambda n,r,*a:bind(g,n,r,*a)
display=E('eglGetDisplay',P,P)(None);major,minor=I(),I()
check(E('eglInitialize',U,P,ip,ip)(display,C.byref(major),C.byref(minor)),'EGL init')
check(E('eglBindAPI',U,U)(0x30A0),'ES API')
cfg,num=P(),I()
check(E('eglChooseConfig',U,P,ip,C.POINTER(P),I,ip)(display,ints(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,16,0x3038),C.byref(cfg),1,C.byref(num)) and num.value,'ES3 config')
surf=E('eglCreatePbufferSurface',P,P,P,ip)(display,cfg,ints(0x3057,w,0x3056,h,0x3038));ctx=E('eglCreateContext',P,P,P,P,ip)(display,cfg,None,ints(0x3098,3,0x3038))
check(surf and ctx and E('eglMakeCurrent',U,P,P,P,P)(display,surf,surf,ctx),'ES3 current')
getstr=G('glGetString',CP,U);renderer=getstr(0x1F01).decode();version=getstr(0x1F02).decode()
def noerr(stage):
 err=G('glGetError',U)();check(err==0,f'{stage} GL error {hex(err)}')
def stat(k,o,f):
 v=I();G('glGet'+k+'iv',None,U,U,ip)(o,f,C.byref(v))
 if not v.value:
  txt=C.create_string_buffer(65536);G('glGet'+k+'InfoLog',None,U,I,ip,P)(o,len(txt),None,txt);raise AssertionError(txt.value.decode())
p=G('glCreateProgram',U)()
for kind,src in [(0x8B31,b'#version 300 es\nlayout(location=0) in vec3 position;uniform mat4 mvp;void main(){gl_Position=mvp*vec4(position,1.);}'),(0x8B30,b'#version 300 es\nprecision highp float;uniform vec3 owner;out vec4 color;void main(){color=vec4(owner,1.);}')]:
 o=G('glCreateShader',U,U)(kind);s=CP(src);G('glShaderSource',None,U,I,C.POINTER(CP),ip)(o,1,C.pointer(s),None);G('glCompileShader',None,U)(o);stat('Shader',o,0x8B81);G('glAttachShader',None,U,U)(p,o)
G('glLinkProgram',None,U)(p);stat('Program',p,0x8B82);G('glUseProgram',None,U)(p)
loc=G('glGetUniformLocation',I,U,CP);mvp=loc(p,b'mvp');owner=loc(p,b'owner')
def gen(n):
 o=U();G(n,None,I,C.POINTER(U))(1,C.byref(o));return o.value
def fbo(fmt):
 f,t,r=gen('glGenFramebuffers'),gen('glGenTextures'),gen('glGenRenderbuffers')
 G('glBindFramebuffer',None,U,U)(0x8D40,f);G('glBindTexture',None,U,U)(0x0DE1,t)
 G('glTexImage2D',None,U,I,I,I,I,I,U,U,P)(0x0DE1,0,0x8058,w,h,0,0x1908,0x1401,None)
 G('glFramebufferTexture2D',None,U,U,U,U,I)(0x8D40,0x8CE0,0x0DE1,t,0)
 G('glBindRenderbuffer',None,U,U)(0x8D41,r);G('glRenderbufferStorage',None,U,U,I,I)(0x8D41,fmt,w,h)
 G('glFramebufferRenderbuffer',None,U,U,U,U)(0x8D40,0x8D00,0x8D41,r)
 check(G('glCheckFramebufferStatus',U,U)(0x8D40)==0x8CD5,'FBO incomplete');b=I();G('glGetIntegerv',None,U,ip)(0x0D56,C.byref(b));return(f,t,r,b.value)
fbos={b:fbo(fmt) for b,fmt in [(16,0x81A5),(24,0x81A6)]}
for requested,(_,_,_,actual) in fbos.items():check(requested==actual,f'depth bits {requested} vs {actual}')
G('glViewport',None,I,I,I,I)(0,0,w,h);G('glEnable',None,U)(0x0B71);G('glDepthFunc',None,U)(0x0203)
G('glDisable',None,U)(0x0B44);G('glDisable',None,U)(0x0BD0)
def draw(vbos,matrix,f,reverse):
 G('glBindFramebuffer',None,U,U)(0x8D40,f);G('glClearColor',None,F,F,F,F)(.05,.07,.1,1);G('glClearDepthf',None,F)(1);G('glClear',None,U)(0x4100)
 m=np.asarray(matrix,np.float32);G('glUniformMatrix4fv',None,I,I,B,P)(mvp,1,0,ptr(m))
 for vao,n,c in reversed(vbos) if reverse else vbos:
  G('glBindVertexArray',None,U)(vao);G('glUniform3f',None,I,F,F,F)(owner,*c);G('glDrawArrays',None,U,I,I)(4,0,n)
 noerr('draw');a=np.empty((h,w,4),np.uint8);G('glReadPixels',None,I,I,I,I,U,U,P)(0,0,w,h,0x1908,0x1401,ptr(a));noerr('read');return np.flipud(a).copy()
report={'renderer':renderer,'version':version,'geometryOwnershipOnly':True,'views':[],'fog':d['fog'],'aglSamples':d['aglSamples']}
for view in d['views']:
 vbos=[];buffers=[]
 for row in view['draws']:
  a=np.fromfile(path/row['file'],np.float32);check(len(a)==row['vertices']*3,row['file']);vao,b=gen('glGenVertexArrays'),gen('glGenBuffers');buffers.append(b)
  G('glBindVertexArray',None,U)(vao);G('glBindBuffer',None,U,U)(0x8892,b);G('glBufferData',None,U,C.c_ssize_t,P,U)(0x8892,a.nbytes,ptr(a),0x88E4)
  G('glVertexAttribPointer',None,U,I,U,B,I,P)(0,3,0x1406,0,0,None);G('glEnableVertexAttribArray',None,U)(0);vbos.append((vao,row['vertices'],row['color']))
 results=[];baseline=None
 for bits,(f,_,_,_) in fbos.items():
  for proj in view['projections']:
   a,b=draw(vbos,proj['mvp'],f,False),draw(vbos,proj['mvp'],f,True);diff=np.any(a[:,:,:3]!=b[:,:,:3],axis=2)
   if baseline is None:baseline=a
   stem=f"{view['id']}-{bits}bit-near-{proj['near']}";Image.fromarray(a).save(path/(stem+'-forward.png'));Image.fromarray(b).save(path/(stem+'-reverse.png'));Image.fromarray(np.uint8(diff)*255,'L').save(path/(stem+'-diff.png'))
   results.append({'bits':bits,'near':proj['near'],'orderDependentPixels':int(diff.sum()),'framePixels':w*h,'differentFromFirstBaseline':int(np.any(a[:,:,:3]!=baseline[:,:,:3],axis=2).sum())})
 report['views'].append({'id':view['id'],'overlapSurvey':view['survey'],'horizon':view['horizon'],'draws':view['draws'],'results':results});print(view['id'],json.dumps(results),flush=True)
 for vao,_,_ in vbos:G('glDeleteVertexArrays',None,I,C.POINTER(U))(1,C.byref(U(vao)))
 for b in buffers:G('glDeleteBuffers',None,I,C.POINTER(U))(1,C.byref(U(b)))
noerr('complete');report['glError']=0;(path/'native-report.json').write_text(json.dumps(report,indent=2));print('PASS GLES diagnostic; no iPhone/FPS/full material claim')

"""Reproducible, approximate photo-relief from the attributed Kutuzov image.
Requires numpy, scipy, Pillow. Does not alter the source image, invent inscriptions,
or claim to reproduce the actual thickness, fastening or relief of the original.
"""
from pathlib import Path
import hashlib, json, math, struct
import numpy as np
from scipy import ndimage
from PIL import Image

source=Path('assets/award-reference/kutuzov-i-mmk.jpg')
output=Path('models/ussr/kutuzov-relief-v2.glb')
raw=source.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='20c721d33e06b2d6daf2500af8e0e854b02624eadbcb2d2472017ba753705cb7'
img=np.asarray(Image.open(source).convert('RGB'))
h,w=img.shape[:2]
# Background is white. Retain the single connected award outline and fill
# enclosed light areas of the enamel; do not modify the photograph itself.
mask=(img.min(axis=2)<230)
labels,n=ndimage.label(mask)
sizes=np.bincount(labels.ravel()); sizes[0]=0
mask=ndimage.binary_fill_holes(labels==sizes.argmax())
mask=ndimage.binary_closing(mask,iterations=2)
ys,xs=np.where(mask)
cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2
assert mask[round(cy),round(cx)]
scale=.050/(xs.max()-xs.min())
N=240
boundary=[]
for ang in np.linspace(0,2*np.pi,N,endpoint=False):
    rad=np.arange(0,500,.5)
    x=np.rint(cx+rad*np.cos(ang)).astype(int)
    y=np.rint(cy-rad*np.sin(ang)).astype(int)
    valid=(x>=0)&(x<w)&(y>=0)&(y<h)
    inds=np.flatnonzero(valid)
    hits=inds[mask[y[inds],x[inds]]]
    assert len(hits)>0
    r=max(0,rad[hits[-1]]-1.0)
    boundary.append((r*np.cos(ang),r*np.sin(ang)))
xy=np.array(boundary)*scale
# Radial fan: center + a raised inner ring + the edge; no false detailed relief.
vert=[]; uv=[]; face=[]
def append(x,y,z):
    vert.append((x,y,z));uv.append(((cx+x/scale)/w,(cy-y/scale)/h));return len(vert)-1
append(0,0,.0036)
for factor,z in ((.46,.0032),(1,.0015)):
    for x,y in xy: append(x*factor,y*factor,z)
for i in range(N):
    j=(i+1)%N; a,b=1+i,1+j; c,d=1+N+i,1+N+j
    face.extend([0,a,b,a,c,d,a,d,b])
front_count=len(face)
# Reverse: deliberately plain disk-like silhouette, matching visible contour.
backCenter=append(0,0,-.0015)
backStart=len(vert)
for x,y in xy: append(x,y,-.0015)
rear=[]
for i in range(N): rear.extend([backCenter,backStart+(i+1)%N,backStart+i])
# Hard side-wall normals by duplicating each plane's vertices.
side=[]
for i in range(N):
    j=(i+1)%N; x,y=xy[i]; x2,y2=xy[j]
    a=append(x,y,.0015);b=append(x,y,-.0015);c=append(x2,y2,-.0015);d=append(x2,y2,.0015)
    side.extend([a,b,c,a,c,d])
# Build vertex normals from actual triangle geometry.
V=np.asarray(vert,dtype='<f4'); UV=np.asarray(uv,dtype='<f4'); normals=np.zeros_like(V)
for a,b,c in np.asarray(face+rear+side).reshape(-1,3):
    n=np.cross(V[b]-V[a],V[c]-V[a]);normals[a]+=n;normals[b]+=n;normals[c]+=n
length=np.linalg.norm(normals,axis=1);assert (length>0).all();normals=(normals/length[:,None]).astype('<f4')
bin_data=bytearray();views=[];access=[]
def view(data,target=None):
    while len(bin_data)%4:bin_data.append(0)
    off=len(bin_data);bin_data.extend(data);entry={'buffer':0,'byteOffset':off,'byteLength':len(data)}
    if target:entry['target']=target
    views.append(entry);return len(views)-1
def acc(ar,ctype,typ,target,minmax=False):
    i=view(ar.tobytes(),target);d={'bufferView':i,'componentType':ctype,'count':len(ar),'type':typ}
    if minmax:d.update(min=ar.min(axis=0).tolist(),max=ar.max(axis=0).tolist())
    access.append(d);return len(access)-1
pos=acc(V,5126,'VEC3',34962,True);normal=acc(normals,5126,'VEC3',34962);tex=acc(UV,5126,'VEC2',34962)
indices=[acc(np.asarray(f,dtype='<u2'),5123,'SCALAR',34963) for f in (face,rear,side)]
image_view=view(raw)
while len(bin_data)%4:bin_data.append(0)
attrs={'POSITION':pos,'NORMAL':normal,'TEXCOORD_0':tex}
obj={'asset':{'version':'2.0','generator':'Museum attributed photo-relief; schematic reverse','extras':{'imageSource':'https://commons.wikimedia.org/wiki/File:Order_of_Mikhail_Kutuzov_1st_class_2nd_type.png','sourceCredit':'Moscow Kremlin Museums; author listed Nikolai Ivanovich Moskalev; Wikimedia Commons, Public Domain Mark; JPEG rendering of source','notice':'Approximate front photo-relief; no authentic back, scale or mounting verified.'}},'extensionsUsed':['KHR_materials_unlit'],'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':[{'attributes':attrs,'indices':idx,'material':mi} for mi,idx in enumerate(indices)]}],'materials':[{'name':'Attributed front photo','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':1},'extensions':{'KHR_materials_unlit':{}}},{'name':'Schematic blank rear','pbrMetallicRoughness':{'baseColorFactor':[.68,.46,.20,1],'metallicFactor':.55,'roughnessFactor':.48}},{'name':'Approximate edge','pbrMetallicRoughness':{'baseColorFactor':[.68,.58,.40,1],'metallicFactor':.5,'roughnessFactor':.42}}],'textures':[{'sampler':0,'source':0}],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],'images':[{'bufferView':image_view,'mimeType':'image/jpeg','name':'Attributed museum image rendering'}],'buffers':[{'byteLength':len(bin_data)}],'bufferViews':views,'accessors':access}
j=json.dumps(obj,ensure_ascii=True,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
output.parent.mkdir(parents=True,exist_ok=True)
output.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(bin_data))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bin_data),b'BIN\0')+bin_data)
print(output,len(output.read_bytes()),len(V),'vertices',len(face)//3,'front triangles')

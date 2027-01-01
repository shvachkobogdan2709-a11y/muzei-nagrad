"""Generate an approximate contour photo-model from the pre-existing modern star asset.
Run with Python 3 (Pillow); outputs glTF 2.0 binary, no invented serial.
"""
import json, struct, math, sys
from pathlib import Path
from PIL import Image
import io
asset=Path(sys.argv[1] if len(sys.argv)>1 else 'assets/rf-awards/catherine-star.webp')
target=Path(sys.argv[2] if len(sys.argv)>2 else 'models/rf/rf-catherine-star-v2.glb')
im=Image.open(asset).convert('RGBA');w,h=im.size
bbox=im.getchannel('A').point(lambda v:255 if v>128 else 0).getbbox()
cx=(bbox[0]+bbox[2]-1)/2;cy=(bbox[1]+bbox[3]-1)/2
a=im.getchannel('A');pixels=a.load()
# sample actual silhouette in 720 directions; centre medallion makes it star-shaped
ring=[]
for i in range(720):
 t=2*math.pi*i/720;dx=math.cos(t);dy=math.sin(t)
 for r in range(math.ceil(math.hypot(w,h)/2),0,-1):
  x=round(cx+r*dx);y=round(cy+r*dy)
  if 0<=x<w and 0<=y<h and pixels[x,y]>160:
   ring.append((x,y));break
# remove immediately repeated raster positions
ring=[p for i,p in enumerate(ring) if p!=ring[i-1]]
if len(ring)<100:raise ValueError('bad contour')
scale=.082/max(bbox[2]-bbox[0],bbox[3]-bbox[1])
# glTF +Y up, +Z front
def point(p,z):return ((p[0]-cx)*scale,(cy-p[1])*scale,z)
# angle samples clockwise in XY; reverse for front normals
ring.reverse()
blob=bytearray();views=[];access=[]
def buf(data,target=None):
 while len(blob)%4:blob.append(0)
 o=len(blob);blob.extend(data);d={'buffer':0,'byteOffset':o,'byteLength':len(data)}
 if target:d['target']=target
 views.append(d);return len(views)-1
def acc(values,kind,component,fmt,tar):
 n=len(values); bv=buf(b''.join(struct.pack('<'+fmt,*v) for v in values),tar)
 item={'bufferView':bv,'componentType':component,'count':n,'type':kind}
 if kind=='VEC3' or kind=='SCALAR':
  item['min']=[min(v[i] for v in values) for i in range(len(values[0]))];item['max']=[max(v[i] for v in values) for i in range(len(values[0]))]
 access.append(item);return len(access)-1
def primitive(pos,nor,tri,mat,uv=None):
 d={'POSITION':acc(pos,'VEC3',5126,'fff',34962),'NORMAL':acc(nor,'VEC3',5126,'fff',34962)}
 if uv:d['TEXCOORD_0']=acc(uv,'VEC2',5126,'ff',34962)
 return {'attributes':d,'indices':acc([(v,) for triad in tri for v in triad],'SCALAR',5123,'H',34963),'material':mat,'mode':4}
n=len(ring);cp=(cx,cy);outer=[point(p,.0008) for p in ring];back=[point(p,-.0012) for p in ring]
front=[point(cp,.0016)]+outer
p=primitive(front,[(0,0,1)]*len(front),[(0,1+i,1+(i+1)%n) for i in range(n)],0,[(x/w,y/h) for x,y in [cp]+ring])
r=primitive([point(cp,-.0012)]+back,[(0,0,-1)]*(n+1),[(0,1+(i+1)%n,1+i) for i in range(n)],1)
ep=[];en=[];et=[]
for i in range(n):
 k=(i+1)%n;d=(outer[k][0]-outer[i][0],outer[k][1]-outer[i][1]);l=math.hypot(*d)
 if not l:continue
 normal=(d[1]/l,-d[0]/l,0)
 b=len(ep);ep += [outer[i],back[i],back[k],outer[k]];en += [normal]*4;et += [(b,b+1,b+2),(b,b+2,b+3)]
s=primitive(ep,en,et,1)
# approximate vertical pin assembly; no claim about exact hardware.
def box(x0,x1,y0,y1,z0,z1):
 verts=[];norms=[];tris=[]
 corners=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
 for ids,no in [((0,3,2,1),(0,0,-1)),((4,5,6,7),(0,0,1)),((0,1,5,4),(0,-1,0)),((2,3,7,6),(0,1,0)),((0,4,7,3),(-1,0,0)),((1,2,6,5),(1,0,0))]:
  b=len(verts);verts += [corners[i] for i in ids];norms += [no]*4;tris +=[(b,b+1,b+2),(b,b+2,b+3)]
 return primitive(verts,norms,tris,2)
png=io.BytesIO();im.save(png,format='PNG');img=buf(png.getvalue())
m={'asset':{'version':'2.0','generator':'Museum contour model — existing star asset, 2027-01-01'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'name':'Modern Catherine breast star (approximate)','primitives':[p,r,s,box(-.00065,.00065,-.020,.020,-.003,-.0012),box(-.0025,.0025,-.022,-.018,-.0036,-.001),box(-.0025,.0025,.018,.022,-.0036,-.001)]}],'materials':[{'name':'Existing modern star front','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.8},'alphaMode':'MASK','alphaCutoff':.5,'doubleSided':True},{'name':'Approximate silver reverse and pin','pbrMetallicRoughness':{'baseColorFactor':[.7,.7,.72,1],'metallicFactor':.7,'roughnessFactor':.48}},{'name':'Schematic pin','pbrMetallicRoughness':{'baseColorFactor':[.37,.37,.40,1],'metallicFactor':.65,'roughnessFactor':.45}}],'textures':[{'source':0}],'images':[{'bufferView':img,'mimeType':'image/png'}],'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(blob)}],'extras':{'reference':'https://www.consultant.ru/document/cons_doc_LAW_129201/8ef210fd09167e7de13ea077aed7902e6d6b3eff/','asset':'assets/rf-awards/catherine-star.webp','scope':'breast star only; approximate silhouette and pin; not an original artefact scan','serialNumberReconstructed':False}}
while len(blob)%4:blob.append(0)
j=json.dumps(m,ensure_ascii=True,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
out=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
target.write_bytes(out);print(target,len(out),len(ring))

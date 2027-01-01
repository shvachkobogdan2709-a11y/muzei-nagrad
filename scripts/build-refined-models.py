#!/usr/bin/env python3
"""Versioned educational 3D refinements from statutory drawings and documented fastener types.
Run from the repository root. Original GLB data, original front primitives and images are retained.
Rear photo-derived textures and shallow surface displacement are interpretations, never 3D scans.
No individual serial number is added. Source crops are official normative illustrations.
"""
import argparse, importlib.util, io, math, json, struct
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
from scipy.ndimage import gaussian_filter, map_coordinates
spec=importlib.util.spec_from_file_location('helpers',Path(__file__).with_name('build-sourced-reverses.py'))
h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
REF=Path('assets/award-reference/refinement-2027-01-01')
PDF='https://www.mos.ru/upload/documents/files/3503/1YkazPrezidentaRFot07092010N1099%28redot10052024%29.pdf#page='
LUKA='https://m.minobrnauki.gov.ru/action/awardpolicy/npa/1.2%20%D0%A3%D0%BA%D0%B0%D0%B7%20%D0%9F%D1%80%D0%B5%D0%B7%D0%B8%D0%B4%D0%B5%D0%BD%D1%82%D0%B0%20%D0%A0%D0%A4%20%E2%84%96%20404%20%D0%9E%D0%B1%20%D0%BE%D1%80%D0%B4%D0%B5%D0%BD%D0%B5%20%D0%9F%D0%B8%D1%80%D0%BE%D0%B3%D0%BE%D0%B2%D0%B0%20%D0%B8%20%D0%BC%D0%B5%D0%B4%D0%B0%D0%BB%D0%B8%20%D0%9B%D1%83%D0%BA%D0%B8%20%D0%9A%D1%80%D1%8B%D0%BC%D1%81%D0%BA%D0%BE%D0%B3%D0%BE.pdf#page=11'
MO='https://minjust.consultant.ru/files/38109/preview/'
# id: (rear primitive, nominal width mm, visual source, color, round face)
DATA={
 'rf-pushkin':(1,32,PDF+'174','silver',True), 'rf-luka':(1,32,LUKA,'silver',True),
 'rf-rescue':(4,32,PDF+'178','silver',True), 'rf-defender':(4,34,PDF+'175','silver',True),
 'rf-combat-dist':(4,32,MO+'26','silver',True), 'rf-fellowship':(4,32,MO+'33','gold',True),
 'rf-george-cross':(4,34,PDF+'166','silver',False), 'rf-george':(4,60,PDF+'137','enamel',False),
 'rf-andrew':(121,60,PDF+'134','gold',False), 'rf-merit':(1,82,PDF+'144','silver',False),
 'rf-mother':(1,30,'https://www.consultant.ru/document/cons_doc_LAW_424448/ec33e361898293e38ee6d22b9b7309f233a8d28b/','gold',False),
 'rf-otvaga':(1,34,PDF+'169','silver',True), 'rf-bravery':(4,32,'https://www.consultant.ru/document/cons_doc_LAW_442760/0d257d2578e6df9132eb2447f181d62e8fac7ae6/','gold',True),
 'rf-honour':(4,42,PDF+'157','silver',False),
 'red-star':(1,47,'https://exponat-online.ru/exhibit/100147/','silver',False),
}
# Only models whose nominal width is documented, measured on the major component, are metrically scaled.
SCALE={'rf-pushkin','rf-luka','rf-rescue','rf-defender','rf-combat-dist','rf-fellowship','rf-george-cross','rf-otvaga','rf-bravery','rf-honour','rf-merit'}
COLORS={'silver':(.58,.58,.57,1),'gold':(.70,.50,.23,1),'enamel':(.90,.90,.86,1)}
def add_material(j,name,color,metallic=.72):
 i=len(j['materials']);j['materials'].append({'name':name,'pbrMetallicRoughness':{'baseColorFactor':list(color),'metallicFactor':metallic,'roughnessFactor':.50},'doubleSided':True});return i

def texture(j,buf,im,name,color):
 f=io.BytesIO();im.save(f,format='PNG',optimize=True);raw=f.getvalue();buf.extend(b'\0'*((-len(buf))%4));v=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':len(buf),'byteLength':len(raw)});buf.extend(raw)
 i=len(j['images']);j['images'].append({'name':name,'bufferView':v,'mimeType':'image/png'});t=len(j['textures']);j['textures'].append({'source':i,'sampler':0} if j.get('samplers') else {'source':i})
 m=add_material(j,name,(1,1,1,1),.43 if color!='enamel' else .17);j['materials'][m]['pbrMetallicRoughness']['baseColorTexture']={'index':t};return m

def positions(j,buf,p):return h.accessor(j,buf,p['attributes']['POSITION'])
def bounds(j,buf,i):
 p=positions(j,buf,j['meshes'][0]['primitives'][i]);return p.min(0),p.max(0)
def geom(j,buf,v,faces,mat,name,uv=None):
 v=np.asarray(v,dtype='<f4');tri=np.asarray(faces,dtype=np.int32);norm=np.zeros_like(v);n=np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]])
 for k in range(3):np.add.at(norm,tri[:,k],n)
 norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-10)
 attrs={'POSITION':h.append_acc(j,buf,v,'VEC3',5126,34962),'NORMAL':h.append_acc(j,buf,norm.astype('<f4'),'VEC3',5126,34962)}
 if uv is not None:attrs['TEXCOORD_0']=h.append_acc(j,buf,np.asarray(uv,dtype='<f4'),'VEC2',5126,34962)
 idx=h.append_acc(j,buf,tri.reshape(-1).astype('<u2'),'SCALAR',5123,34963)
 assert len(v)<65536
 j['meshes'][0]['primitives'].append({'attributes':attrs,'indices':idx,'material':mat,'mode':4,'extras':{'refinement':name}})

def torus(j,buf,x,y,z,R,r,mat,axis='z',name='Suspension eye'):
 v=[];ix=[];n=40;k=10
 for a in range(n):
  t=2*math.pi*a/n
  for b in range(k):
   p=2*math.pi*b/k;X=(R+r*math.cos(p))*math.cos(t);Y=(R+r*math.cos(p))*math.sin(t);Z=r*math.sin(p)
   if axis=='x':X,Y,Z=Z,Y,X
   if axis=='y':X,Y,Z=X,Z,Y
   v.append((x+X,y+Y,z+Z))
 for a in range(n):
  for b in range(k):
   A=a*k+b;B=((a+1)%n)*k+b;C=a*k+(b+1)%k;D=((a+1)%n)*k+(b+1)%k;ix.extend(((A,B,C),(B,D,C)))
 geom(j,buf,v,ix,mat,name)

def cylinder(j,buf,a,b,r,mat,name):
 a=np.array(a);b=np.array(b);d=b-a;d=d/np.linalg.norm(d);e=np.cross(d,[0,0,1] if abs(d[2])<.9 else [0,1,0]);e=e/np.linalg.norm(e);f=np.cross(d,e);n=24
 v=[p+r*(e*math.cos(i*2*math.pi/n)+f*math.sin(i*2*math.pi/n)) for p in (a,b) for i in range(n)]+[a,b];tri=[]
 for i in range(n):
  t=(i+1)%n;tri.extend(((i,t,i+n),(t,t+n,i+n),(2*n,t,i),(2*n+1,i+n,t+n)))
 geom(j,buf,v,tri,mat,name)

def pin(j,buf,x,y,z,span,mat,vertical=False):
 # Hinge, pin and catch: schematic, modelled only where the normative source shows a brooch.
 p=np.array([x,y,z]);axis=np.array([0,1,0]) if vertical else np.array([1,0,0]);a=p-axis*span/2;b=p+axis*span/2;back=np.array([0,0,-span*.055]);rad=span*.027
 for c in (a,b):cylinder(j,buf,c,c+back,rad*1.9,mat,'Pin hinge/catch foot')
 cylinder(j,buf,a+back,b+back,rad,mat,'Pin shaft')

def clear_number(im,id):
 # Keep generic number marker/blank only. No specimen number. Cross and sign use separate clean graphic below.
 return im

def circle_texture(id,color):
 src=clear_number(Image.open(REF/(id+'-normative.png')).convert('L'),id).resize((384,384),Image.Resampling.LANCZOS)
 a=np.array(src,dtype=np.float32);yy,xx=np.mgrid[:384,:384];rr=np.hypot(xx-191.5,yy-191.5)/191.5;inside=rr<.96
 # Neutralise the scan's colour cast and improve contrast locally without claiming height measurement.
 lo,hi=np.percentile(a[inside],[4,96]);a=np.clip((a-lo)/max(hi-lo,1),0,1);a=0.46+0.38*a
 a=np.clip(a+(a-gaussian_filter(a,2))*.40,0,1)
 a[rr>1]=.60
 # Recover legible normative legends where the official scan has too few pixels.
 # Only the lettering field is renewed; the actual statutory emblem/architecture remains.
 if id in ('rf-combat-dist','rf-fellowship'):
  mask=Image.new('L',(512,512));h.arc(mask,'МИНИСТЕРСТВО ОБОРОНЫ',209,156,35);h.arc(mask,'РОССИЙСКОЙ ФЕДЕРАЦИИ',209,158,33,lower=True)
  ink=np.asarray(mask.resize((384,384),Image.Resampling.LANCZOS),dtype=float)/255
  band=(rr>.69)&(rr<.94);a[band]=.67;a=a*(1-ink)+.34*ink
 elif id=='rf-defender':
  mask=Image.new('L',(512,512));h.line(mask,'ЗАЩИТНИКУ',364,30,300);h.line(mask,'СВОБОДНОЙ',402,30,275);h.line(mask,'РОССИИ',440,29,180)
  ink=np.asarray(mask.resize((384,384),Image.Resampling.LANCZOS),dtype=float)/255
  band=(yy>259)&(rr<.91);a[band]=.65;a=a*(1-ink)+.34*ink
 rgb=np.stack([a*(1 if color=='silver' else 1.18),a*(1 if color=='silver' else .96),a*(.98 if color=='silver' else .57)],2)
 return Image.fromarray(np.uint8(np.clip(rgb,0,1)*255),'RGB')

def uv_texture(j,buf,i,im,mat):
 p=j['meshes'][0]['primitives'][i];pos=positions(j,buf,p);lo=pos.min(0);hi=pos.max(0);uv=np.stack(((hi[0]-pos[:,0])/(hi[0]-lo[0]),(hi[1]-pos[:,1])/(hi[1]-lo[1])),1)
 p['attributes']['TEXCOORD_0']=h.append_acc(j,buf,uv.astype('<f4'),'VEC2',5126,34962);p['material']=mat

def relief_disc(j,buf,i,im,mat):
 # Actual shallow tessellation oriented to the reverse. Only high-pass luminance informs the tiny
 # displacement; source lighting is not a depth map. Original front and rear contour remain intact.
 lo,hi=bounds(j,buf,i);pos=positions(j,buf,j['meshes'][0]['primitives'][i]);center=(lo+hi)/2;R=min((hi-lo)[:2])/2
 rad=np.hypot(pos[:,0]-center[0],pos[:,1]-center[1])/R;profile=[]
 for r in np.unique(np.round(rad,3)):
  sel=np.abs(rad-r)<.0015;profile.append((r,float(np.min(pos[sel,2]))))
 profile.sort();a=np.array(im.convert('L'),dtype=float)/255;a=np.maximum(a-gaussian_filter(a,4),0);a=gaussian_filter(a,.8)
 v=[];uv=[];ix=[];n=112;k=38
 for row in range(k+1):
  r=.955*row/k
  for col in range(n):
   t=2*np.pi*col/n;u=.5+r*np.cos(t)*.5;w=.5+r*np.sin(t)*.5;x=center[0]-(u-.5)*(hi[0]-lo[0]);y=center[1]-(w-.5)*(hi[1]-lo[1]);z=np.interp(r,[x[0] for x in profile],[x[1] for x in profile])-R*.0008-R*.024*float(map_coordinates(a,[[w*383],[u*383]],order=1)[0]);v.append((x,y,z));uv.append((u,w))
 for row in range(k):
  for col in range(n):
   A=row*n+col;B=row*n+(col+1)%n;C=A+n;D=B+n;ix.extend(((B,D,C),) if row==0 else ((A,B,C),(B,D,C)))
 geom(j,buf,v,ix,mat,'Photo-informed shallow relief (not measured depth)',uv)

def monogram_texture(id):
 src=Image.open(REF/(id+'-normative.png')).convert('RGB');im=Image.new('RGB',(512,512),(172,171,168) if id=='rf-george-cross' else (233,230,218));d=ImageDraw.Draw(im)
 if id=='rf-george':
  # The official display contains placeholder 0000; explicitly omit it.
  w,hg=src.size;c=src.crop((int(w*.34),int(hg*.33),int(w*.66),int(hg*.66))).resize((152,152),Image.Resampling.LANCZOS)
  d.ellipse((177,177,335,335),fill=(160,111,53));im.paste(c,(180,180));
 else:
  w,hg=src.size;c=src.crop((int(w*.31),int(hg*.31),int(w*.69),int(hg*.69))).convert('L').resize((202,202),Image.Resampling.LANCZOS);c=ImageOps.autocontrast(c,cutoff=2);d.ellipse((151,151,361,361),fill=(105,105,101));im.paste(ImageOps.colorize(c,(70,70,68),(235,235,230)),(155,155));
  font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',23);d.text((256,452),'4-я степ',font=font,fill=(76,76,74),anchor='mm')
 return im

def eye_for(j,buf,i,mat):
 lo,hi=bounds(j,buf,i);R=(hi[0]-lo[0])*.039;x=(lo[0]+hi[0])/2;y=hi[1]+R*.69;torus(j,buf,x,y,0,R,R*.26,mat,axis='x',name='Separate integral eye linking disk to ring')

def refine(id):
 i,mm,source,color,round_face=DATA[id];folder='rf' if id.startswith('rf-') else 'ussr';src=Path('models')/folder/(id+'-relief-v1.glb');out=src.with_name(id+'-detail-v2.glb');j,buf=h.parse(src);lo,hi=bounds(j,buf,i);mat=add_material(j,'Approximate documented fastening metal',COLORS[color]);notes=[]
 if id in ['rf-pushkin','rf-luka','rf-rescue','rf-defender','rf-combat-dist','rf-fellowship']:
  im=circle_texture(id,color);m=texture(j,buf,im,'Official drawing, reverse — processed',color);uv_texture(j,buf,i,im,m);relief_disc(j,buf,i,im,m);eye_for(j,buf,i,mat);notes=['official reverse drawing','photo-informed shallow relief','separate suspension eye']
 elif id in ['rf-george-cross','rf-george']:
  im=monogram_texture(id);m=texture(j,buf,im,'Source-based reverse monogram, no serial',color);uv_texture(j,buf,i,im,m);eye_for(j,buf,i,mat);notes=['reverse monogram from official drawing','separate eye']
  if id=='rf-george-cross':notes.append('IV degree (silver, no bow); degree legend')
  else:
   x,y,z=(bounds(j,buf,1)[0]+bounds(j,buf,1)[1])/2;cylinder(j,buf,(x,y,-.07),(x,y,-.093),.53,mat,'Central rear plate');pin(j,buf,x,y,-.093,1.05,mat,True);notes.append('star vertical pin (illustrative)')
 elif id=='rf-andrew':
  # Official drawing of the eagle shows the white motto ribbon; the original ensemble remains schematic.
  srcim=Image.open(REF/(id+'-normative.png')).convert('RGB');w,hh=srcim.size
  strip=srcim.crop((int(w*.27),int(hh*.59),int(w*.73),int(hh*.72)))
  im=Image.new('RGB',(512,512),(170,125,58));strip=strip.resize((410,118),Image.Resampling.LANCZOS);im.paste(strip,(51,230))
  # Source phrase added legibly at small scale; original source ribbon retained as reference crop.
  d=ImageDraw.Draw(im);d.rounded_rectangle((56,241,456,335),radius=15,fill=(238,235,222),outline=(125,92,42),width=4);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',29);d.text((256,289),'ЗА ВЕРУ И ВЕРНОСТЬ',font=font,fill=(35,32,30),anchor='mm')
  m=texture(j,buf,im,'Illustrative white enamel motto ribbon from official description',color);uv_texture(j,buf,121,im,m);uv_texture(j,buf,115,im,m);notes=['white enamel reverse motto on two representations of badge; chain and other components not reconstructed']
 elif id=='rf-merit':
  x,y,z=(lo+hi)/2;cylinder(j,buf,(x,y,-.07),(x,y,-.13),1.19,mat,'Central rear plate');pin(j,buf,x,y+.35,-.13,2.0,mat);notes=['horizontal pin on breast star, based on statutory drawing; not complete order']
 elif id=='rf-mother':
  a,b=bounds(j,buf,4);pin(j,buf,(a[0]+b[0])/2,(a[1]+b[1])/2,-.075,1.82,mat);eye_for(j,buf,i,mat);notes=['horizontal pin on bow, separate suspension eye']
 elif id in ['rf-otvaga','rf-bravery','rf-honour']:
  eye_for(j,buf,i,mat);notes=['separate suspension eye; no fabricated specimen number']
 elif id=='red-star':
  # Dark typographic marking modelled as glyph-only geometry, not an added rectangular plate.
  im=Image.new('L',(120,60));d=ImageDraw.Draw(im);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19);d.text((60,15),'МОНЕТНЫЙ',font=f,fill=255,anchor='mm');d.text((60,42),'ДВОР',font=f,fill=255,anchor='mm');m=add_material(j,'Illustrative mint marking',(0.30,.30,.29,1),.6)
  v=[];tri=[];a=np.array(im);ys,xs=np.where(a>150)
  for yy,xx in zip(ys,xs):
   x=.145-xx/120*.29;y=.63-yy/60*.19;di=.29/120;dj=.19/60;k=len(v);v.extend([(x,y,-.0454),(x-di,y,-.0454),(x,y-dj,-.0454),(x-di,y-dj,-.0454)]);tri.extend([(k,k+2,k+1),(k+1,k+2,k+3)])
  geom(j,buf,v,tri,m,'Illustrative mint legend');notes=['mint legend for documented late variant; number omitted']
 if id in SCALE:
  factor=mm/1000/(hi[0]-lo[0]);j['nodes'][0]['scale']=[float(factor)]*3
 # This metadata records only documented major-part dimension; other measurements remain approximate.
 j.setdefault('extras',{})['refinement32']={'source':source,'nominalWidthMm':mm if id in SCALE else None,'notScan':True,'serialNumbersReconstructed':False,'notes':notes}
 h.write(out,j,buf);print(id,out.stat().st_size,notes)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('ids',nargs='*');a=p.parse_args()
 for id in a.ids or DATA:refine(id)

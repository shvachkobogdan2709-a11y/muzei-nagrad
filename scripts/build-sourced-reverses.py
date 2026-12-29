#!/usr/bin/env python3
"""Add modelled (not scanned) raised inscriptions and symbols to selected existing GLBs.
The original meshes, accessors and embedded images are retained byte-for-byte.
Requirements: Python 3, numpy, Pillow, scipy; Liberation Serif / DejaVu Sans fonts.
"""
import argparse, io, json, math, struct
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt

N=512
FONT_PATH='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
SERIF='/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
SYMBOL='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
SANS='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
DEF4='https://sammlung.ru/?page_id=56930'
MOSCAU='https://www.lib.tsu.ru/mminfo/2020/000462771/1944/1944_025.pdf#page=1'
LABOUR='https://m.bigenc.ru/vault/373565e19c215de5d2fe0430b197432b.pdf#page=5'
DATA={
 'leningrad':('defense',DEF4),'odessa':('defense',DEF4),'sevastopol':('defense',DEF4),'stalingrad':('defense',DEF4),
 'moscow':('defense',MOSCAU),'caucasus':('defense',MOSCAU),
 'arctic':('defense','https://artillery-museum.ru/assets/files/buklet-ordena-varuant-.pdf#page=24'),
 'kiev':('defense','https://bort85185.spb.ru/upload/memory80/Ukaz_Kiev.pdf#page=2'),
 'partisan':('defense','https://sun.tsu.ru/mminfo/2020/000462771/1943/1943_006.pdf#page=1'),
 'berlin':('berlin','https://rosguard.gov.ru/uploads/2017/06/052016.pdf#page=41'),
 'koenigsberg':('koenigsberg','https://exponat-online.ru/exhibit/7138982/'),
 'japan':('japan','https://veimmuseum.ru/news/detail.php?ELEMENT_ID=2167'),
 'victory-medal':('victory','https://encyclopedia.pp1.victorymuseum.ru/awards/121'),
 'home-front':('home','https://ar.culture.ru/ru/subject/medal-za-doblestnyy-trud-v-vov-1'),
 'labour-valor':('labour',LABOUR),'labour-distinction':('labour',LABOUR),
 'veteran':('veteran','https://azretsultan.kz/rus/medal-veteran-truda/'),
 'twenty':('twenty','https://ru.wikisource.org/wiki/Указ_Президиума_ВС_СССР_от_07.05.1965_№_3545-VI'),
 'virgin':('virgin','https://exponat-online.ru/exhibit/15189099/'),
 'drowning':('drowning','https://www.gosnagrada.ru/historyutop.htm'),
 'rf-courage':('rf-courage','https://www.consultant.ru/document/cons_doc_LAW_104589/c02eeb9c10400756a309a79009eef666607db611/'),
 'rf-friendship':('rf-friendship','https://www.consultant.ru/document/cons_doc_LAW_104589/ea7c8ca0f312c9bda33466e60f8920f0d7419f0d/'),
 'rf-nevsky':('rf-nevsky','https://www.consultant.ru/document/cons_doc_LAW_104589/14e481e6ee1d6a058ef01b1a789d47eeecf0950a/'),
 'rf-pirogov':('rf-pirogov','https://www.consultant.ru/document/cons_doc_LAW_355370/a58f348141274170e0a1de363d77a258bdf23e8c/'),
 'rf-hero':('hero','https://www.consultant.ru/document/cons_doc_LAW_15523/cc6b54f55b09ac341b6c30458e97a7ff381f3068/'),
 'rf-hero-labour':('hero-labour','https://www.consultant.ru/document/cons_doc_LAW_144201/8fa12fca769796e30b96f7f12385d8869d0cbbdc/'),
}
def tight_text(s, fpath, size, w=None, h=None):
    f=ImageFont.truetype(fpath,size)
    bb=f.getbbox(s)
    im=Image.new('L',(bb[2]-bb[0]+4,bb[3]-bb[1]+4))
    ImageDraw.Draw(im).text((2-bb[0],2-bb[1]),s,font=f,fill=255)
    im=im.crop(im.getbbox())
    if w is not None and im.width>w: im=im.resize((int(w),im.height),Image.Resampling.LANCZOS)
    if h is not None and im.height>h: im=im.resize((im.width,int(h)),Image.Resampling.LANCZOS)
    return im

def place(im,stamp,x,y):
    # max composition, retain overlapping raised details without destroying existing ones
    x=int(x-stamp.width/2); y=int(y-stamp.height/2)
    assert 0<=x and 0<=y and x+stamp.width<=N and y+stamp.height<=N
    old=np.array(im.crop((x,y,x+stamp.width,y+stamp.height)))
    im.paste(Image.fromarray(np.maximum(old,np.array(stamp))), (x,y))

def line(im,s,y,h,w=400,x=256,font=FONT_PATH):
    stamp=tight_text(s,font,100,w,h)
    # scale all dimensions to intended character height, retaining letter spacing aspect where possible
    if stamp.height!=h: stamp=stamp.resize((min(w,round(stamp.width*h/stamp.height)),h),Image.Resampling.LANCZOS)
    place(im,stamp,x,y)

def hammer(im,x,y,h):
    stamp=tight_text('☭',SYMBOL,200,h=h)
    stamp=stamp.resize((round(stamp.width*h/stamp.height),h),Image.Resampling.LANCZOS)
    place(im,stamp,x,y)

def star(im,x,y,r,ink=255):
    pts=[(x+(r if i%2==0 else .44*r)*math.sin(i*math.pi/5),y-(r if i%2==0 else .44*r)*math.cos(i*math.pi/5)) for i in range(10)]
    ImageDraw.Draw(im).polygon(pts,fill=ink)

def arc(im,s,r,span,h,font=FONT_PATH,lower=False):
    # top-centred circular text, glyphs read left-to-right when the reverse is viewed.
    f=ImageFont.truetype(font,100)
    widths=[f.getlength(ch) for ch in s]
    total=sum(widths); acc=0
    for ch,ww in zip(s,widths):
        theta=math.radians(-span/2+span*(acc+ww/2)/total);acc+=ww
        if ch==' ':continue
        pos=(256+r*math.sin(theta),256+r*math.cos(theta) if lower else 256-r*math.cos(theta))
        glyph=tight_text(ch,font,100)
        width=min(int(2*math.pi*r*span/360*ww/total*.84),round(glyph.width*h/glyph.height))
        glyph=glyph.resize((max(2,width),h),Image.Resampling.LANCZOS)
        glyph=glyph.rotate(math.degrees(theta) if lower else -math.degrees(theta),expand=True,resample=Image.Resampling.BICUBIC)
        place(im,glyph,*pos)

def leaf(im,base,tip,width,ink=220):
    d=ImageDraw.Draw(im);a=np.array(base,dtype=float);b=np.array(tip,dtype=float);v=b-a
    perp=np.array([-v[1],v[0]])/max(np.linalg.norm(v),1e-8)
    t=np.linspace(0,1,16);side=[a+u*v+perp*width*np.sin(u*np.pi) for u in t]
    side2=[a+u*v-perp*width*np.sin(u*np.pi) for u in t[::-1]]
    d.polygon([tuple(p) for p in side+side2],fill=ink)
    d.line([tuple(a+v*.12),tuple(a+v*.84)],fill=255,width=2)
def ellipse_rim(d,r=238,ink=175,width=5):
    d.ellipse((256-r,256-r,256+r,256+r),outline=ink,width=width)
def mask(design):
    im=Image.new('L',(N,N));d=ImageDraw.Draw(im)
    if design=='defense':
        hammer(im,256,102,102)
        for s,y,w in [('ЗА НАШУ',207,320),('СОВЕТСКУЮ',286,405),('РОДИНУ',363,320)]:
            line(im,s,y,52,w,font=SERIF)
    elif design=='berlin':
        for s,y,h in [('2',137,64),('МАЯ',213,62),('1945',286,63)]:line(im,s,y,h,260,font=SANS)
        star(im,256,372,45)
    elif design in ('koenigsberg','japan'):
        star(im,256,91,55)
        a,b=('10','АПРЕЛЯ') if design=='koenigsberg' else ('3','СЕНТЯБРЯ')
        line(im,a,182,57,180,font=SANS);line(im,b,254,62,410,font=SANS);line(im,'1945',337,72,280,font=SANS)
    elif design=='victory':
        arc(im,'ЗА ПОБЕДУ НАД ГЕРМАНИЕЙ',205,267,47)
        for s,y,w in [('В ВЕЛИКОЙ',203,280),('ОТЕЧЕСТВЕННОЙ ВОЙНЕ',259,340),('1941–1945 ГГ.',315,290)]:line(im,s,y,45,w)
        star(im,256,443,25)
    elif design=='home':
        arc(im,'ЗА ДОБЛЕСТНЫЙ ТРУД',205,245,48)
        hammer(im,256,131,64)
        for s,y,w in [('В ВЕЛИКОЙ',201,290),('ОТЕЧЕСТВЕННОЙ',248,333),('ВОЙНЕ',294,200),('1941–1945 ГГ.',350,290)]:line(im,s,y,39,w)
        star(im,256,440,24)
    elif design=='labour':
        line(im,'ТРУД В СССР',221,52,401)
        line(im,'— ДЕЛО ЧЕСТИ',291,49,417);ellipse_rim(d)
    elif design=='veteran':
        for s,y,w in [('ЗА',140,100),('ДОЛГОЛЕТНИЙ',217,365),('ДОБРОСОВЕСТНЫЙ',295,430),('ТРУД',375,170)]:line(im,s,y,48,w)
        ellipse_rim(d)
    elif design=='twenty':
        # The catalogue describes the centre as a star over XX;
        # use a simplified field of rays, not a tracing of an individual medal.
        for a in np.linspace(0,2*np.pi,52,endpoint=False):
            x1=256+94*math.cos(a);y1=256+94*math.sin(a)
            x2=256+157*math.cos(a);y2=256+157*math.sin(a)
            d.line((x1,y1,x2,y2),fill=105,width=3)
        arc(im,'ДВАДЦАТЬ ЛЕТ ПОБЕДЫ',207,142,36)
        arc(im,'В ВЕЛИКОЙ ОТЕЧЕСТВЕННОЙ ВОЙНЕ 1941–1945 ГГ.',207,204,29,lower=True)
        line(im,'XX',256,190,258,font=FONT_PATH);im=im.point(lambda x:int(x*.78));star(im,256,256,69);d=ImageDraw.Draw(im)
        ellipse_rim(d)
    elif design=='virgin':
        # Rays emerge above the symbol at bottom, branches follow the left/right rim.
        for a in np.linspace(-2.70,-.44,11):
            d.line((256,410,256+292*math.cos(a),410+292*math.sin(a)),fill=115,width=4)
        ellipse_rim(d)
        star(im,256,59,25)
        hammer(im,256,416,90)
        stem=[(224,451),(151,418),(105,363),(78,291),(76,214),(95,151),(137,105),(184,79)]
        d.line(stem,fill=180,width=7,joint='curve')
        for i in range(1,len(stem)-1):
            x,y=stem[i];leaf(im,(x,y),(x-22,y-45),9);leaf(im,(x,y),(x+34,y-29),10)
        right=[(289,455),(354,423),(401,366),(431,292),(436,221),(407,144),(354,93)]
        d.line(right,fill=180,width=7,joint='curve')
        for x,y,a in [(396,340,-26),(420,252,-10),(397,170,30),(357,108,48)]:
            corn=Image.new('L',(50,92));cd=ImageDraw.Draw(corn);cd.ellipse((11,4,39,86),fill=160)
            for cy in range(14,79,11):
                for cx in (16,26,34):cd.ellipse((cx-4,cy-5,cx+4,cy+5),fill=230)
            corn=corn.rotate(a,expand=True,resample=Image.Resampling.BICUBIC)
            place(im,corn,x,y);leaf(im,(x,y+35),(x-33,y-16),11);leaf(im,(x,y+35),(x+28,y-8),10)
    elif design=='drowning':
        hammer(im,252,159,115)
        stem=[(105,358),(161,340),(220,311),(273,277),(321,230),(355,174),(368,116)]
        d.line(stem,fill=220,width=6,joint='curve')
        for i in range(1,len(stem)-1):
            x,y=stem[i]
            leaf(im,(x,y),(x-42,y-43),13);leaf(im,(x,y),(x+43,y+13 if i<4 else y-39),13)
        line(im,'СССР',418,45,230,font=SANS);ellipse_rim(d)
    elif design=='rf-courage':
        line(im,'МУЖЕСТВО',256,56,302,font=SERIF)
    elif design=='rf-friendship':
        d.ellipse((116,116,396,396),outline=172,width=7)
        for t,y,w in [('МИР',211,125),('И',245,36),('ДРУЖБА',280,174)]:line(im,t,y,28,w,font=SERIF)
    elif design=='rf-nevsky':
        line(im,'ЗА ТРУДЫ И ОТЕЧЕСТВО',255,32,418,font=SANS)
    elif design=='rf-pirogov':
        for t,y,w in [('МИЛОСЕРДИЕ,',246,220),('ДОЛГ,',282,90),('САМООТВЕРЖЕННОСТЬ',318,260)]:line(im,t,y,31,w,font=SANS)
    elif design=='hero':
        line(im,'ГЕРОЙ',232,24,138,font=SERIF);line(im,'РОССИИ',263,24,158,font=SERIF)
    elif design=='hero-labour':
        line(im,'ГЕРОЙ ТРУДА',225,19,214,font=SANS);line(im,'РОССИЙСКОЙ',251,19,192,font=SANS);line(im,'ФЕДЕРАЦИИ',277,19,162,font=SANS)
    else: raise ValueError(design)
    return im

def parse(path):
    b=path.read_bytes()
    magic,version,length=struct.unpack_from('<4sII',b)
    assert magic==b'glTF' and version==2 and length==len(b)
    size=struct.unpack_from('<I',b,12)[0]
    j=json.loads(b[20:20+size]); assert b[size+24:size+28]==b'BIN\x00'
    return j,bytearray(b[size+28:])

def accessor(j,bin,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
    dt={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
    c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    assert 'byteStride' not in v
    return np.frombuffer(bin,dtype=dt,count=a['count']*c,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c).copy()

def rear_location(j,bin,id):
    candidates=[]
    for p in j['meshes'][0]['primitives']:
        pos=accessor(j,bin,p['attributes']['POSITION'])
        ix=accessor(j,bin,p['indices']).reshape(-1,3)
        if 'NORMAL' in p['attributes']:
            norm=accessor(j,bin,p['attributes']['NORMAL'])
            select=(norm[ix][:,:,2].mean(1)<-.8)&(pos[ix][:,:,1].max(1)<-.1)&(np.abs(pos[ix][:,:,2]+.019).max(1)<.00001)
            sel=ix[select]
            if len(sel)==96:
                v=pos[sel]; candidates.append((v.min((0,1)),v.max((0,1)),p['material'],v))
        elif np.ptp(pos[:,2])<1e-6 and pos[:,2].max()<0:
            # RF star has 11 vertices, alternate medical/defense models have circular flat bases.
            if (id.startswith('rf-hero') and len(pos)==11) or (id.startswith('rf-') and not id.startswith('rf-hero') and p['material']==1 and len(pos)>=16) or (not id.startswith('rf-') and len(pos)==98):
                candidates.append((pos.min(0),pos.max(0),p['material'],pos[ix]))
    assert len(candidates)==1,(id,len(candidates))
    lo,hi,mat,faces=candidates[0];return lo,hi,mat,faces

def append_acc(j,buf,a,typ,component,target):
    pad=(-len(buf))%4;buf.extend(b'\0'*pad)
    view=len(j['bufferViews']);offset=len(buf);raw=a.tobytes();buf.extend(raw)
    j['bufferViews'].append(dict(buffer=0,byteOffset=offset,byteLength=len(raw),target=target))
    new=dict(bufferView=view,componentType=component,count=len(a),type=typ)
    if typ=='VEC3' and target==34962:
        new.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    if typ=='SCALAR':new.update(min=[int(a.min())],max=[int(a.max())])
    idx=len(j['accessors']);j['accessors'].append(new);return idx

def create_relief(j,buf,id,design,source,preview=None):
    lo,hi,mat,faces=rear_location(j,buf,id)
    W,H=hi[:2]-lo[:2]
    # Artist-generated local relief; unlike a photo overlay it consists of actual 3D triangles.
    im=mask(design)
    if design in ('rf-courage','hero'):
        outline=Image.new('L',(N,N));draw=ImageDraw.Draw(outline)
        for tri in faces:
            pts=[((hi[0]-x)/W*(N-1),(hi[1]-y)/H*(N-1)) for x,y,z in tri]
            draw.polygon(pts,fill=255)
        dist=distance_transform_edt(np.asarray(outline)>0)
        rim=np.where((dist>7)&(dist<13),165,0).astype(np.uint8)
        im=Image.fromarray(np.maximum(np.array(im),rim))
    if preview: im.save(preview)
    # A two-pixel bevel around lettering and symbols. Height is deliberately approximate.
    M=193 if design=='twenty' else 225
    h=np.array(im.resize((M,M),Image.Resampling.LANCZOS),dtype=np.float32)/255
    h=gaussian_filter(h,0.65)
    h[h<.08]=0
    # Keep every relief vertex within the actual back-face geometry; verify triangle coverage in rear view.
    ys,xs=np.where(h>.12)
    coords=np.stack([hi[0]-(xs/(M-1))*W,hi[1]-(ys/(M-1))*H],1)
    def inside(points,tri):
        a,b,c=tri[:,:2];v0=b-a;v1=c-a;v2=points-a
        det=v0[0]*v1[1]-v0[1]*v1[0]
        if abs(det)<1e-10:return np.zeros(len(points),bool)
        u=(v2[:,0]*v1[1]-v2[:,1]*v1[0])/det;v=(v0[0]*v2[:,1]-v0[1]*v2[:,0])/det
        return (u>=-1e-5)&(v>=-1e-5)&(u+v<=1.00001)
    contained=np.zeros(len(coords),bool)
    for tri in faces:contained|=inside(coords,tri)
    assert contained.mean()>.999,(id,contained.mean())
    # only build surface cells near the mark, so the surrounding original back is unchanged.
    active=(h[:-1,:-1]+h[:-1,1:]+h[1:,:-1]+h[1:,1:])>0.08
    cy,cx=np.where(active);mapping={};vertices=[];polys=[]
    depth=min(W,H)*.0042; offset=min(W,H)*.00008
    def vertex(y,x):
        key=int(y)*M+int(x)
        if key not in mapping:
            mapping[key]=len(vertices)
            vertices.append([hi[0]-x/(M-1)*W,hi[1]-y/(M-1)*H,lo[2]-offset-depth*h[y,x]])
        return mapping[key]
    for y,x in zip(cy,cx):
        a,b,c,d=vertex(y,x),vertex(y,x+1),vertex(y+1,x),vertex(y+1,x+1)
        polys.extend(((a,c,b),(b,c,d)))
    v=np.asarray(vertices,dtype='<f4');tri=np.asarray(polys,dtype=np.int32)
    normals=np.zeros_like(v)
    ns=np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]])
    for k in range(3):np.add.at(normals,tri[:,k],ns)
    normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-10)
    original=j['materials'][mat];pbr=original['pbrMetallicRoughness'].copy()
    if design in ('rf-friendship','rf-nevsky'):
        # The normative order descriptions specify silver with gilding.
        # Apply the colour to the original reverse plane only, leaving front and edges untouched.
        gilded=pbr.copy();gilded['baseColorFactor']=[.68,.48,.18,1]
        new_base=len(j['materials']);j['materials'].append({'name':'Approximate gilt reverse surface','pbrMetallicRoughness':gilded,'doubleSided':True})
        for prim in j['meshes'][0]['primitives']:
            pp=accessor(j,buf,prim['attributes']['POSITION'])
            if prim['material']==mat and np.ptp(pp[:,2])<1e-6 and np.isclose(pp[:,2].min(),lo[2]):
                prim['material']=new_base
        pbr=gilded.copy()
    # Do not fake black or painted letters: use the same metal, with slightly different polish.
    pbr['roughnessFactor']=0.52
    newmat=len(j['materials']);j['materials'].append({'name':'Reconstructed raised reverse — '+design,'pbrMetallicRoughness':pbr,'doubleSided':False})
    p=append_acc(j,buf,v,'VEC3',5126,34962);n=append_acc(j,buf,normals.astype('<f4'),'VEC3',5126,34962)
    assert len(v)<65536
    idx=append_acc(j,buf,tri.reshape(-1).astype('<u2'),'SCALAR',5123,34963)
    j['meshes'][0]['primitives'].append({'attributes':{'POSITION':p,'NORMAL':n},'indices':idx,'material':newmat,'mode':4,'extras':{'reverseResearch':source,'representation':'Modelled relief; approximate typography and placement; not a scan. No specimen number.'}})
    j.setdefault('extras',{})['sourcedReverse']={'source':source,'design':design,'notScan':True,'serialNumbersReconstructed':False}
    return len(v),len(tri)

def write(path,j,buf):
    buf.extend(b'\0'*((-len(buf))%4));j['buffers'][0]['byteLength']=len(buf)
    js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*((-len(js))%4)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\x00')+buf)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('ids',nargs='*');parser.add_argument('--previews',type=Path);args=parser.parse_args()
    for id in args.ids or DATA:
        design,source=DATA[id];p=Path('models')/('rf' if id.startswith('rf-') else 'ussr')/(id+'-relief-v1.glb')
        j,buf=parse(p)
        out=p.with_name(id+'-relief-v2.glb')
        preview=args.previews/(id+'.png') if args.previews else None
        stats=create_relief(j,buf,id,design,source,preview)
        write(out,j,buf);print(id,*stats,out.stat().st_size)
if __name__=='__main__':main()

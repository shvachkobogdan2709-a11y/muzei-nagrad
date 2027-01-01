#!/usr/bin/env python3
"""Second, conservative pass on the 19 conditional models left in the 3.1 inventory.
Existing front primitives, texture payloads, and entire versioned old files are retained.
Recreated fastening geometry is typological, not a reconstruction of a specific specimen.
Build with Python, numpy, scipy, Pillow from repository root.
"""
import importlib.util, math, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.spatial import ConvexHull
from scipy.spatial.distance import pdist
s=importlib.util.spec_from_file_location('r',Path(__file__).with_name('build-refined-models.py'))
r=importlib.util.module_from_spec(s);s.loader.exec_module(r)
RULES='https://base.garant.ru/70822540/'
SAMMLUNG='https://sammlung.ru/?page_id=15109'
MUSEUM='https://museum-artillery.ru/assets/files/buklet-ordena-varuant-.pdf#page='
INSTRUCTION='https://musrzn.ru/uploads/images/files/instruktziya_po_uchetu_i_khraneniyu_muzeynykh_tzennostey_iz_dragmetallov.pdf#page='
MOTHER='https://meganorm.ru/mega_doc/dop1/34/ukaz_prezidiuma_vs_sssr_ot_03_07_1979_N_360-X_red_ot_22_08/0/ukaz_prezidiuma_vs_sssr_ot_18_08_1944_ob_utverzhdenii.html'
VICTORY='https://meganorm.ru/mega_doc/dop1/34/ukaz_prezidiuma_vs_sssr_ot_03_07_1979_N_360-X_red_ot_22_08/0/ukaz_prezidiuma_vs_sssr_ot_08_11_1943_s_izm_ot_18_08_1944_ob.html'
FRIEND='https://meganorm.ru/mega_doc/dop1/34/ukaz_prezidiuma_vs_sssr_ot_03_07_1979_N_360-X_red_ot_22_08/0/ukaz_prezidiuma_vs_sssr_ot_17_12_1972_N_3683-VIII_red_ot_18.html'
LABOUR='https://meganorm.ru/mega_doc/dop_norm/55/preyskurant_N_13-02-01_edinye_tarify_na_perevozku/0/ukaz_prezidiuma_vs_sssr_ot_18_01_1974_N_5380-VIII_red_ot_25.html'
CATHERINE='https://adm.gov10.ru/upload/iblock/470/hudw5lgvcdast4xho411mknlc0w7gfba/Ukaz_Prezidenta_RF_ot_03.05.2012_N_573_red._ot_19.11.2021_.pdf#page=5'
# source of cited feature; second source for dimension or specimen; nominal major planar size;
# dimension metric ('span' = maximum planar chord, 'width' = horizontal width), body cutoff for suspended signs.
# The fastening concept and approximate proportions are the only intended alterations.
D={
'nevsky':(RULES,'https://exponat-online.ru/exhibit/10733163/',50,'span',None,'Винтовое крепление позднего типа по правилам 19.06.1943: круглая гайка, выступающий штифт с условной резьбой. Ориентир размера знака 50 мм (музейный экземпляр МПК 13077/3 Н 11432).'),
'ushakov':(INSTRUCTION+'19',MUSEUM+'22',56,'span',None,'Орден Ушакова II степени: уточнены круглая гайка и винт. Номинальный размер звезды 56 мм; геометрия крепления приблизительна.'),
'nakhimov':(INSTRUCTION+'20',MUSEUM+'22',56,'span',None,'Орден Нахимова I степени: уточнены круглая гайка и винт. Номинальный размер звезды 56 мм; геометрия крепления приблизительна.'),
'suvorov':(RULES,'https://m.bigenc.ru/vault/ab4981ecfc1bca0915851524ec58fe76.pdf#page=1',49,'span',None,'Орден Суворова II степени, поздний винтовой тип: уточнены гайка и штифт. Номинальный размер знака 49 мм.'),
'khmelnitsky':('https://artillery-museum.ru/assets/files/buklet-ordena-varuant-.pdf#page=18','https://base.garant.ru/70822602/',55,'span',None,'Орден Богдана Хмельницкого I степени: уточнено винтовое крепление с круглой гайкой, ориентир размера 55 мм.'),
'kutuzov':(RULES,SAMMLUNG,50,'span',None,'Орден Кутузова I степени, поздний винтовой тип: вместо пустого оборота добавлены круглая гайка и штифт; условный размер звезды 50 мм.'),
'victory':(VICTORY,None,72,'span',None,'По указу 08.11.1943 уточнено винтовое крепление с гайкой и размер знака 72 мм. Варианты с булавкой не реконструированы.'),
'service':(INSTRUCTION+'23','https://www.booksite.ru/avia/1974/1974_12.pdf#page=7',65,'span',None,'Орден «За службу Родине в Вооружённых Силах СССР» I степени: уточнены круглая гайка и выступающий штифт. Ориентир 65 мм между гладкими концами; размер 58 мм между лучистыми концами отдельно не воспроизведён.'),
'glory':('https://base.garant.ru/70822596/',None,46,'span',-.125,'Орден Славы I степени: на обороте добавлен круг 19 мм и объёмная надпись «СССР», уточнено соединительное ушко. Размер знака 46 мм.'),
'red-banner':(RULES,'https://victorymuseum.ru/about/museum-collection/numismatics/orden-krasnogo-znameni/',None,None,-.04,'Поздний тип на пятиугольной колодке по правилам 19.06.1943: уточнены кольцо подвески и булавка. Номинальный размер не назначен без подтверждения конкретной разновидности.'),
'honour':('https://m.bigenc.ru/vault/373565e19c215de5d2fe0430b197432b.pdf#page=4',RULES,32.5,'width',-.13,'Орден «Знак Почёта» позднего типа: уточнено соединение ушка и кольца, булавка колодки. Номинальная ширина знака 32,5 мм.'),
'friendship':(FRIEND,None,47,'span',-.125,'Орден Дружбы народов: уточнены раздельное ушко и кольцо подвески, булавка колодки. Номинальный размер знака 47 мм.'),
'mother':(MOTHER,None,28,'span',.205,'Орден «Мать-героиня»: уточнены соединение знака с фигурной планкой и горизонтальная булавка. Номинальный размер 28 мм между серебристыми лучами.'),
'personal-courage':('https://rosguard.gov.ru/uploads/2023/01/19893.pdf#page=10',None,45,'span',-.145,'Орден «За личное мужество»: уточнены ушко, кольцо и булавка колодки. Номинальный размер лучистой звезды 45 мм.'),
'courage':('https://exponat-online.ru/exhibit/1742792/','https://exponat-online.ru/exhibit/20935071/',37,'width',-.145,'Медаль «За отвагу» на пятиугольной колодке: уточнены ушко и застёжка по музейному описанию ТОКМ КП8743/1 НМЗ3788. Диаметр 37 мм.'),
'merit':('https://exponat-online.ru/exhibit/17728186/',RULES,32,'width',-.23,'Медаль «За боевые заслуги» позднего типа: добавлено отдельное ушко, уточнена застёжка колодки, диаметр 32 мм (ТИКМ КП880 Н-210).'),
'maternal-glory':('https://exponat-online.ru/exhibit/3347711/',MOTHER,29,'width',.215,'Орден «Материнская слава» I степени: уточнены ушко и застёжка банта. Ширина знака 29 мм согласно музейному экземпляру ШМЗ-ОФ20041/2 ФАЛ333.'),
'labour-glory':(LABOUR,None,41,'width',-.12,'Орден Трудовой Славы I степени: уточнены ушко, кольцо и булавка колодки; ширина знака 41 мм (описание 43×41 мм).'),
'rf-catherine':(CATHERINE,None,82,'span',None,'Показана только нагрудная звезда ордена образца 2012 года. Уточнена тыльная булавка с шарниром и зацепом; номинальный размер звезды 82 мм. Знак и лента не входят в модель.'),
}
SCREWS={'nevsky','ushakov','nakhimov','suvorov','khmelnitsky','kutuzov','victory','service'}
# estimated connector locations from actual photo silhouettes; not measured specimen coordinates.
JOINT={
'glory':(.0,-.065,.047,.63), 'red-banner':(.0,-.015,.040,.62),'honour':(.0,-.070,.045,.64),
'friendship':(0,-.065,.045,.63),'mother':(0,.29,.077,.77),'personal-courage':(0,-.085,.049,.63),
'courage':(0,-.095,.035,.61),'merit':(0,-.19,.035,.61),'maternal-glory':(0,.24,.035,.65),'labour-glory':(0,-.085,.037,.58)
}
def planar_measure(v,metric):
    xy=v[:,:2].astype(float)
    if metric=='width':return float(np.ptp(xy[:,0]))
    if metric=='height':return float(np.ptp(xy[:,1]))
    return float(pdist(xy[ConvexHull(xy).vertices]).max())
def thread(j,buf,z0,z1,radius,mat):
    # Reduced schematic continuous helix around a solid stud.
    v=[];f=[];turns=4;n=turns*48;k=8
    for i in range(n+1):
        a=2*math.pi*turns*i/n;z=z0+(z1-z0)*i/n
        for b in range(k):
            a2=2*math.pi*b/k;d=radius+radius*.17*math.cos(a2);v.append([d*math.cos(a),d*math.sin(a),z+radius*.17*math.sin(a2)])
    for i in range(n):
        for b in range(k):
            A=i*k+b;B=i*k+(b+1)%k;C=A+k;D=B+k;f.extend([(A,B,C),(B,D,C)])
    r.geom(j,buf,v,f,mat,'Illustrative helical screw thread')
def screw(j,buf,z,R,mat,light,existing=False):
    # Rounded washer and nut, unmarked; intentionally not a particular mint's hardware.
    if existing:
        # Service: overlay the original circular washer and nut without duplicating their silhouette.
        r.cylinder(j,buf,(0,0,-.076),(0,0,-.082),.28,mat,'Round support washer')
        r.torus(j,buf,0,0,-.081,.265,.014,light,name='Rounded washer rim')
        r.cylinder(j,buf,(0,0,-.132),(0,0,-.14),.2,mat,'Round fastening nut')
        r.torus(j,buf,0,0,-.139,.185,.014,light,name='Rounded nut rim')
        r.cylinder(j,buf,(0,0,-.130),(0,0,-.225),.065,mat,'Exposed screw stud')
        thread(j,buf,-.147,-.22,.065,light)
    else:
        r.cylinder(j,buf,(0,0,z+R*.006),(0,0,z-R*.040),R*.23,mat,'Screw support washer')
        r.cylinder(j,buf,(0,0,z-R*.031),(0,0,z-R*.095),R*.32,mat,'Round fastening nut')
        r.torus(j,buf,0,0,z-R*.091,R*.295,R*.025,light,name='Rounded nut rim')
        rad=R*.071
        r.cylinder(j,buf,(0,0,z-R*.087),(0,0,z-R*.225),rad,mat,'Exposed screw stud')
        thread(j,buf,z-R*.105,z-R*.218,rad,light)
def pin(j,buf,x,y,z,span,mat,light,vert=False,existing=False):
    # A hinge barrel, two feet and closed-wire catch. Not a manufacturing drawing.
    A=np.array([0.,1.,0.]) if vert else np.array([1.,0.,0.]);B=np.array([1.,0.,0.]) if vert else np.array([0.,1.,0.]);Z=np.array([0.,0.,-1.]);C=np.array([x,y,z]);a=C-A*span*.49;b=C+A*span*.49;t=span*.045
    for p in (a,b):r.cylinder(j,buf,p+Z*(-t*.12),p+Z*t,t*1.35,mat,'Brooch hinge or catch foot')
    r.cylinder(j,buf,a-B*t*1.7+Z*t,a+B*t*1.7+Z*t,t*.85,light,'Hinge barrel')
    r.torus(j,buf,*tuple(b+Z*t),t*.85,t*.27,light,axis='x' if vert else 'y',name='Wire catch loop')
    if not existing:r.cylinder(j,buf,a+Z*t,b+Z*t,t*.43,light,'Brooch pin shaft')
def letters(j,buf,label,x,y,z,W,H,mat):
    im=Image.new('L',(180,64));d=ImageDraw.Draw(im);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',52)
    d.text((90,32),label,fill=255,font=font,anchor='mm');a=np.asarray(im.crop(im.getbbox()))>140
    h,w=a.shape;v=[];tri=[];index={}
    def point(ix,iy,depth):
        key=(ix,iy,depth)
        if key not in index:
            index[key]=len(v);v.append((x+W/2-ix/w*W,y+H/2-iy/h*H,z-depth*H*.08))
        return index[key]
    for iy,ix in zip(*np.where(a)):
        c=[(ix,iy),(ix+1,iy),(ix+1,iy+1),(ix,iy+1)]
        q=[point(*p,1) for p in c];tri.extend([(q[0],q[2],q[1]),(q[0],q[3],q[2])])
        for edge,(dx,dy) in enumerate([(0,-1),(1,0),(0,1),(-1,0)]):
            nx,ny=ix+dx,iy+dy
            if 0<=nx<w and 0<=ny<h and a[ny,nx]:continue
            u,vv=c[edge],c[(edge+1)%4];b1=point(*u,0);b2=point(*vv,0);t1=point(*u,1);t2=point(*vv,1);tri.extend([(b1,b2,t2),(b1,t2,t1)])
    r.geom(j,buf,v,tri,mat,'Raised USSR legend — statutory wording, illustrative glyphs')
def gitblob(p):
    b=p.read_bytes();return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
prior=json.loads(Path('docs/refinement-3d-2027-01-01.json').read_text())
rows=[]
for row in prior['rows']:
    id=row['id'];now={'id':id,'name':row['name'],'previousModel':row['model'],'previousGitBlob':row['gitBlob'],'model':row['model'],'gitBlob':row['gitBlob'],'historicalClassification':row['historicalClassification'],'status':'unchanged'}
    if id not in D:rows.append(now);continue
    source,secondary,mm,metric,cut,desc=D[id];src=Path(row['model']);assert gitblob(src)==row['gitBlob']
    out=src.with_name(id+'-detail-v3.glb')
    j,buf=r.h.parse(src);orig=list(j['meshes'][0]['primitives']);v=r.positions(j,buf,orig[0]);body=v if cut is None else v[v[:,1]<cut]
    measure=planar_measure(body,metric) if mm else None
    scale=mm/1000/measure if mm else 1
    if mm:j['nodes'][0]['scale']=[scale]*3
    silver=(.51,.50,.48,1);bright=(.68,.67,.64,1)
    if id=='ushakov':silver=(.22,.22,.21,1);bright=(.30,.30,.29,1)
    if id in ['glory','mother']:silver=(.58,.40,.16,1);bright=(.76,.56,.27,1)
    mat=r.add_material(j,'Illustrative fastening alloy, not measured',silver,.68)
    light=r.add_material(j,'Rounded fastening edges, illustrative',bright,.74)
    replaced=[]
    if id in SCREWS:
        R=float(max(np.ptp(body[:,:2],axis=0)))/2
        if id=='service':
            z=float(r.positions(j,buf,orig[1])[:,2].min());screw(j,buf,z,R,mat,light,True)
        else:
            if len(orig)==3 and id!='kutuzov':replaced=[2];j['meshes'][0]['primitives']=orig[:2]
            z=float(r.positions(j,buf,orig[1])[:,2].min());screw(j,buf,z,R,mat,light)
    elif id=='rf-catherine':
        replaced=[3,4,5];j['meshes'][0]['primitives']=orig[:3]
        pin(j,buf,0,0,-.0012,.042,mat,light,vert=True)
    else:
        x,y,R,py=JOINT[id]
        # In older assets the connector was part of the photograph-based solid silhouette;
        # add the separate metal loops on the reverse rather than editing the photo.
        z=-.047 if len(orig)>2 else -.023
        r.torus(j,buf,x,y,z-R*.12,R,R*.19,light,axis='z',name='Articulated suspension ring')
        r.torus(j,buf,x,y-R*.9,z-R*.17,R*.68,R*.22,mat,axis='x',name='Separate suspension eye')
        # Existing rear pin shaft is retained. Refine the endpoints from the illustrated construction.
        if len(orig)>2:
            lo,hi=r.bounds(j,buf,4);py=float((lo[1]+hi[1])/2);span=float(hi[0]-lo[0])*.92
            pin(j,buf,0,py,float(lo[2])+.016,span,mat,light,existing=True)
        else:
            # Thin old shaft preserved; the new clasp assembly is centred on it.
            old=r.positions(j,buf,orig[1]);shaft=old[(old[:,2]<-.055)&(old[:,1]>.32)]
            span=float(np.ptp(shaft[:,0]));py=float((shaft[:,1].min()+shaft[:,1].max())/2)
            pin(j,buf,0,py,-.045+span*.045,span,mat,light,existing=True)
        if id=='glory':
            rad=.019/scale/2;c=(float((body[:,0].min()+body[:,0].max())/2),-.59)
            gold=r.add_material(j,'Statutory gold-colour rear medallion — illustrative',(.53,.36,.15,1),.68)
            ink=r.add_material(j,'Raised gold alloy letters — illustrative',(.89,.71,.37,1),.68)
            r.cylinder(j,buf,(*c,-.044),(*c,-.056),rad,gold,'Statutory 19 mm reverse circle')
            r.torus(j,buf,*c,-.055,rad*.96,rad*.035,gold,name='Reverse circle edge')
            letters(j,buf,'СССР',*c,-.056,rad*1.46,rad*.40,ink)
    desc+=' Учебная реконструкция; размеры мелких деталей, точный рельеф, клейма и индивидуальный номер не подтверждены.'
    notes={'source':source,'secondarySource':secondary,'nominalSizeMm':mm,'measurement':metric,'componentCutY':cut,'measuredLocalUnits':measure,'notScan':True,'serialNumbersReconstructed':False,'replacedOriginalPrimitiveIndices':replaced}
    j.setdefault('extras',{})['refinement32batch2']=notes
    r.h.write(out,j,buf)
    now.update(model=str(out),gitBlob=gitblob(out),status='partially-refined',source=source,sourceSecondary=secondary,nominalSizeMm=mm,measurement=metric,componentCutY=cut,measuredLocalUnits=measure,replacedOriginalPrimitiveIndices=replaced,refinement=desc)
    rows.append(now);print(id,out.stat().st_size,mm,metric)
assert len(rows)==68 and sum(x['status']=='partially-refined' for x in rows)==19
manifest={'date':'2027-01-01','baseCommit':'bcf9983249a24483f83a18c3cb9e9e2a9b0775cf','scope':'19 remaining conditional models; retain prior 15 and all other original versions','counts':{'partially-refined':19,'unchanged':49,'cumulativeRefined':34},'rows':rows}
Path('docs/refinement-3d-2027-01-01-batch2.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')

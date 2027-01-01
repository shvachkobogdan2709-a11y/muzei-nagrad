#!/usr/bin/env python3
"""Final eight earlier detailed/photo-based 3D models. Retain all original files and photo payloads.
Nominal scale and added hardware/lettering are educational interpretations, not specimen scans.
Run from repository root with numpy, scipy and Pillow."""
import importlib.util, math, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.spatial import ConvexHull
from scipy.spatial.distance import pdist
s=importlib.util.spec_from_file_location('r',Path(__file__).with_name('build-refined-models.py'))
r=importlib.util.module_from_spec(s);s.loader.exec_module(r)
D={
'rf-suvorov-medal': (0,0,'width',32,'https://minjust.gov.ru/ru/documents/7992/',None,'Диаметр медали Суворова 32 мм; уточнено отдельное ушко, связывающее медаль и кольцо. Сохранены фотографии профиля Суворова и оборота со скрещёнными клинками.'),
'gold-star':(0,0,'ray',15,'https://rubitnet.ru/USSR/Normative-legal-acts-of-the-USSR/ussr_4208.php','https://victorymuseum.ru/about/museum-collection/numismatics/medal-zolotaya-zvezda-geroya-sovetskogo-soyuza/','По описанию 16.10.1939: луч от центра 15 мм; колодка раннего типа приблизительно соответствует прямоугольной колодке 25×15 мм. На обороте вместо плоской текстуры моделированы выпуклые буквы «ГЕРОЙ СССР» и тонкий бортик, уточнена круглая гайка на винте. Размер букв и колодки приблизителен.'),
'hammer':(0,3,'reference-diameter',33.5,'https://exponat-online.ru/exhibit/819942/',None,'По музейному экземпляру СОФ-2620/1: ориентир диаметра звезды 33,5 мм. Сохранены объёмные буквы «ГЕРОЙ СОЦИАЛИСТИЧЕСКОГО ТРУДА», исходная форма и круглая гайка; уточнён видимый конец винта.'),
'lenin':(3,0,'width',38,'https://exponat-online.ru/exhibit/1095845/','https://base.garant.ru/70822540/','Орден Ленина подвесного типа: номинальная ширина знака 38 мм по музейному экземпляру 1 ОФ. Добавлено отдельное ушко; фотографии обеих сторон и колодка сохранены.'),
'october':(0,0,'span',43,'https://exponat-online.ru/exhibit/22791280/','https://ar.culture.ru/ru/subject/orden-oktyabrskaya-revolyuciya','Орден Октябрьской Революции: ориентир 43 мм между вершинами эмалевой звезды по музейному описанию. Масштаб оценён по внешнему контуру фотомодели, а не по точно выделенным вершинам эмали. Уточнено ушко; исходные фотографии и колодка с пятью синими полосами сохранены.'),
'patriotic':(0,0,'span',45,'https://chelmuseum.ru/science/articles/ordena-otechestvennoj-vojny-v-fondah-istoricheskogo-muzeya-yuzhnogo-urala/','https://base.garant.ru/70822608/','Орден Отечественной войны I степени раннего подвесного образца 1942 года; ориентир размера 45 мм между противоположными концами по описанию, масштаб по контуру фотомодели. Добавлено ушко знака, сохранены промежуточное кольцо, штифт, фото оборота и колодка с гайкой. Это не поздний винтовой тип 1943 года.'),
'labour-banner':(3,0,'width',37,'https://ar.culture.ru/mdf/subject/orden-trudovogo-krasnogo-znameni-7',None,'Орден Трудового Красного Знамени подвесного образца: музейный габарит 44×37 мм; масштаб по ширине 37 мм. Уточнено отдельное ушко знака; фотографии обеих сторон сохранены.'),
'border':(0,0,'width',32,'https://meganorm.ru/mega_doc/dop1/34/ukaz_prezidiuma_vs_sssr_ot_03_07_1979_N_360-X_red_ot_22_08/0/ukaz_prezidiuma_vs_sssr_ot_13_07_1950_red_ot_18_07_1980_ob.html','https://base.garant.ru/70822540/','Медаль «За отличие в охране государственной границы СССР»: диаметр 32 мм, сохранены атрибутированные фотографии обеих сторон и имеющиеся кольцо с ушком. На тыльной стороне колодки добавлена условная горизонтальная булавка по общему типу пятиугольной колодки.')
}
LIMIT=' Учебная реконструкция; точный профиль рельефа, размеры мелких деталей, клейма и индивидуальный номер не подтверждены. Новые номера не добавлены.'
def measure(j,buf,id,m,p,metric):
    pos=r.positions(j,buf,j['meshes'][m]['primitives'][p])
    if metric=='ray':return float(pos[:,1].max())
    if metric=='reference-diameter':
        # Measure the actual outer horizontal tips of the five-point star.
        xy=r.positions(j,buf,j['meshes'][0]['primitives'][0])
        return float(np.ptp(xy[:,0]) / math.sin(math.radians(72)))
    if metric=='width':return float(np.ptp(pos[:,0]))
    xy=pos[:,:2].astype(float);return float(pdist(xy[ConvexHull(xy).vertices]).max())
def letters(j,buf,label,x,y,z,W,H,mat):
    im=Image.new('L',(220,80));d=ImageDraw.Draw(im);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',52)
    d.text((110,40),label,fill=255,font=font,anchor='mm');a=np.asarray(im.crop(im.getbbox()))>140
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
    r.geom(j,buf,v,tri,mat,'Raised statutory legend — illustrative letter shapes')
def gitblob(p):
    b=p.read_bytes();return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def build():
    prior=json.loads(Path('docs/refinement-3d-2027-01-01-batch2.json').read_text());rows=[]
    for old in prior['rows']:
        id=old['id'];row={k:old[k] for k in ('id','name','model','gitBlob','historicalClassification')}
        row.update(previousModel=row['model'],previousGitBlob=row['gitBlob'],status='unchanged')
        if id not in D:rows.append(row);continue
        mesh,prim,metric,mm,source,secondary,note=D[id];src=Path(row['model']);j,buf=r.h.parse(src)
        size=measure(j,buf,id,mesh,prim,metric);scale=mm/(1000*size)
        if id=='hammer':scale=1.0 # a metric model is already within 0.02 mm of the documented diameter
        original_roots=j['scenes'][j.get('scene',0)]['nodes'][:]
        newmesh={'name':'Versioned educational detail','primitives':[]};j['meshes'].append(newmesh)
        ctx=dict(j);ctx['meshes']=[newmesh]
        metal=r.add_material(j,'Approximate documented fastening metal',(.60,.59,.56,1) if id in ('rf-suvorov-medal','border','october','labour-banner') else (.68,.49,.23,1))
        if id=='rf-suvorov-medal':r.torus(ctx,buf,0,-.806,0,.115,.029,metal,'x','Separate integral medal eye')
        elif id=='gold-star':
            base=r.add_material(j,'Rear gold field',(.66,.46,.20,1),.68)
            raised=r.add_material(j,'Relief gold letters',(.50,.32,.12,1),.65)
            j['meshes'][13]['primitives'][0]['material']=base
            # Thin raised rear rim described in the 1939 decree. Use the actual original contour.
            outline=np.unique(r.positions(j,buf,j['meshes'][13]['primitives'][0])[:,:2],axis=0)
            outline=outline[np.linalg.norm(outline,axis=1)>.1]
            outline=outline[np.argsort(np.arctan2(outline[:,1],outline[:,0]))]
            v=[(float(x),float(y),-.083) for x,y in outline]+[(float(x*.965),float(y*.965),-.083) for x,y in outline]
            k=len(outline);faces=[]
            for i in range(k):
                t=(i+1)%k;faces.extend(((i,k+i,t),(t,k+i,k+t)))
            r.geom(ctx,buf,v,faces,metal,'Thin raised gold rim from statutory description')
            letters(ctx,buf,'ГЕРОЙ',0,.115,-.076,.69,.156,raised)
            letters(ctx,buf,'СССР',0,-.105,-.076,.57,.156,raised)
            r.cylinder(ctx,buf,(0,1.66,-.087),(0,1.66,-.172),.31,metal,'Circular mount nut')
            r.torus(ctx,buf,0,1.66,-.17,.285,.019,metal,name='Rounded nut rim')
        elif id=='hammer':
            r.cylinder(ctx,buf,(0,.01665,-.0056),(0,.01665,-.00665),.00068,metal,'Exposed central threaded stud')
            r.torus(ctx,buf,0,.01665,-.00635,.00068,.00008,metal,name='Schematic thread edge')
        elif id=='lenin':r.torus(ctx,buf,0,-.256,0,.042,.012,metal,'x','Separate sign eye')
        elif id=='october':r.torus(ctx,buf,0,-3.04,0,1.02,.26,metal,'x','Separate sign eye')
        elif id=='patriotic':r.torus(ctx,buf,0,.231,0,.016,.004,metal,'x','Separate sign eye for 1942 suspension')
        elif id=='labour-banner':r.torus(ctx,buf,.04,-.15,0,.043,.012,metal,'x','Separate sign eye')
        elif id=='border':
            r.pin(ctx,buf,.07,4.7,-.1,2.1,metal)
            r.cylinder(ctx,buf,(-.98,4.54,-.216),(-.98,4.86,-.216),.095,metal,'Hinge barrel')
            r.torus(ctx,buf,1.12,4.7,-.216,.1,.036,metal,'y','Wire catch')
        n=len(j['nodes']);j['nodes'].append({'name':'Additional historical detail','mesh':len(j['meshes'])-1});j['nodes'].append({'name':'Nominal metric scale','scale':[scale]*3,'children':original_roots+[n]})
        j['scenes'][j.get('scene',0)]['nodes']=[n+1]
        metadata={'source':source,'secondarySource':secondary,'nominalMm':mm,'measurement':metric,'originalMesh':mesh,'originalPrimitive':prim,'originalMeasure':size,'scale':scale,'notScan':True,'serialNumbersReconstructed':False}
        j.setdefault('extras',{})['refinement32final']=metadata
        dst=Path('models')/('rf' if id.startswith('rf-') else 'ussr')/(id+'-detail-v4.glb')
        r.h.write(dst,j,buf)
        row.update(model=str(dst),gitBlob=gitblob(dst),status='partially-refined',source=source,secondarySource=secondary,refinement=note+LIMIT,nominalMm=mm,metric=metric,originalMesh=mesh,originalPrimitive=prim,originalMeasure=size,scale=scale)
        rows.append(row);print(id,round(size*scale*1000,3),dst.stat().st_size)
    manifest={'date':'2027-01-01','baseCommit':'12aea5c10c0cd55f165a44afffd64066ba6667f9','scope':'Eight previously detailed or photo-based models; 26 sourced reverse versions retained; all 68 accounted for','counts':{'partially-refined':8,'unchanged':60,'cumulativeRefined':42,'sourcedRetained':26},'rows':rows}
    Path('docs/refinement-3d-2027-01-01-final.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':build()

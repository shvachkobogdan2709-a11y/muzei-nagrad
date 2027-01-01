#!/usr/bin/env python3
"""Model two reverse reliefs using official drawings (not scans).
Preserve all source mesh primitives and textures; sample the original rear surface.
No specimen number. Units remain those of the source model, not metrological scale.
"""
import importlib.util
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
spec=importlib.util.spec_from_file_location('base',Path(__file__).with_name('build-sourced-reverses.py'))
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
N=512
DATA={
 'rf-luka':(1,'https://www.consultant.ru/document/cons_doc_LAW_355370/a24814cff289f92463e41eb684235f74fa64894d/'),
 'rf-rescue':(4,'https://www.consultant.ru/document/cons_doc_LAW_104589/6d01b4746b7178ed8daa2fc12df9d6e6b11008d6/'),
}
def branch(im, points, widths, kind):
    d=ImageDraw.Draw(im);d.line(points,fill=205,width=6,joint='curve')
    for i in range(1,len(points)-1):
        p=np.array(points[i],float); tangent=np.array(points[i+1],float)-np.array(points[i-1],float)
        tangent/=np.linalg.norm(tangent); cross=np.array([-tangent[1],tangent[0]])
        for side in (-1,1):
            tip=p+tangent*(26 if kind=='palm' else 24)+cross*side*widths[i-1]
            if kind=='oak':
                # Lobed outline, deliberately simplified.
                v=tip-p; vperp=np.array([-v[1],v[0]])/np.linalg.norm(v)
                vals=[(0,0),(.23,8),(.38,15),(.49,8),(.63,13),(.77,5),(1,0)]
                polygon=[tuple(p+v*t+vperp*w) for t,w in vals]+[tuple(p+v*t-vperp*w) for t,w in vals[::-1]]
                d.polygon(polygon,fill=205);d.line([tuple(p),tuple(tip)],fill=250,width=2)
            else:base.leaf(im,p,tip,5 if kind=='palm' else 10,210)
def mask(id):
    im=Image.new('L',(N,N));d=ImageDraw.Draw(im)
    if id=='rf-luka':
        # The 2020 decree illustration has four centered lines, branches below and at the sides,
        # empty space for the individual number, and the small shield at the bottom.
        for text,y,h,w in [('ЗА',72,30,65),('ВЕРНОСТЬ',129,36,276),('ДОЛГУ И',185,35,222),('СИЛУ ДУХА',238,35,258)]:
            base.line(im,text,y,h,w,font=base.SERIF)
        left=[(277,432),(218,423),(166,399),(119,363),(91,317),(82,268),(78,217),(105,165)]
        right=[(512-x,y) for x,y in left]
        branch(im,left,[24]*6,'olive');branch(im,right,[24]*6,'olive')
        # Shield and simplified bowl of Hygieia (not a tracing of an individual medal).
        d.polygon([(207,363),(305,363),(305,423),(256,460),(207,423)],outline=235,width=5)
        d.arc((229,374,284,405),0,180,fill=245,width=5)
        d.line([(256,404),(256,427),(240,431),(272,431)],fill=230,width=5)
        d.line([(261,379),(270,373),(278,380),(272,388),(259,395),(250,405),(256,415)],fill=220,width=5,joint='curve')
    else:
        # Official drawing places the two text lines right of a half-wreath sweeping
        # from upper left down and across the lower field.
        base.line(im,'ЗА СПАСЕНИЕ',224,29,270,x=320,font=base.SERIF)
        base.line(im,'ПОГИБАВШИХ',272,29,270,x=320,font=base.SERIF)
        branch(im,[(225,404),(183,380),(141,337),(111,283),(98,220),(111,158),(145,107),(184,79)], [24]*6,'palm')
        branch(im,[(241,414),(199,391),(163,354),(126,313),(111,266),(116,212),(146,171)], [29]*5,'laurel')
        branch(im,[(160,377),(207,398),(259,414),(311,409),(362,387),(401,354)], [23]*4,'oak')
        base.ellipse_rim(d,r=238,ink=175,width=5)
    return im

def sample_z(xy,faces):
    z=np.full(len(xy),np.nan)
    for tri in faces:
        a,b,c=tri;u=b[:2]-a[:2];v=c[:2]-a[:2]
        det=u[0]*v[1]-u[1]*v[0]
        if abs(det)<1e-10:continue
        d=xy-a[:2];s=(d[:,0]*v[1]-d[:,1]*v[0])/det;t=(u[0]*d[:,1]-u[1]*d[:,0])/det
        inside=(s>=-1e-6)&(t>=-1e-6)&(s+t<=1+1e-6)
        z[inside]=a[2]+s[inside]*(b[2]-a[2])+t[inside]*(c[2]-a[2])
    if not np.all(np.isfinite(z)):raise ValueError('Relief outside original rear surface')
    return z

def build(id,primitive,source):
    src=Path('models/rf')/(id+'-relief-v1.glb');out=src.with_name(id+'-relief-v2.glb')
    j,buf=base.parse(src);p=j['meshes'][0]['primitives'][primitive]
    pos=base.accessor(j,buf,p['attributes']['POSITION']);inds=base.accessor(j,buf,p['indices']).reshape(-1,3)
    faces=pos[inds];lo=pos.min(0);hi=pos.max(0);W,H=hi[:2]-lo[:2]
    im=mask(id);Path('previews').mkdir(exist_ok=True);im.save(Path('previews')/(id+'-mask.png'))
    M=257;h=gaussian_filter(np.asarray(im.resize((M,M),Image.Resampling.LANCZOS),np.float32)/255,.65);h[h<.08]=0
    active=(h[:-1,:-1]+h[:-1,1:]+h[1:,:-1]+h[1:,1:])>.1
    cy,cx=np.where(active);mapping={};coords=[];height=[];polys=[]
    def vertex(y,x):
        key=int(y)*M+int(x)
        if key not in mapping:
            mapping[key]=len(coords);coords.append([hi[0]-x/(M-1)*W,hi[1]-y/(M-1)*H]);height.append(h[y,x])
        return mapping[key]
    for y,x in zip(cy,cx):
        a,b,c,d=vertex(y,x),vertex(y,x+1),vertex(y+1,x),vertex(y+1,x+1)
        polys.extend(((a,c,b),(b,c,d)))
    coords=np.array(coords);z=sample_z(coords,faces)
    # Approximate height over local surface. Original engraved individual numbers are not invented.
    v=np.column_stack([coords,z-.00015*min(W,H)-np.asarray(height)*.008*min(W,H)]).astype('<f4')
    tri=np.asarray(polys,dtype=np.int32);norm=np.zeros_like(v)
    ns=np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]])
    for k in range(3):np.add.at(norm,tri[:,k],ns)
    norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-10)
    pbr=j['materials'][p['material']]['pbrMetallicRoughness'].copy();pbr['roughnessFactor']=0.48
    mat=len(j['materials']);j['materials'].append({'name':'Approximate modelled reverse relief — '+id,'pbrMetallicRoughness':pbr,'doubleSided':False})
    a=base.append_acc(j,buf,v,'VEC3',5126,34962);n=base.append_acc(j,buf,norm.astype('<f4'),'VEC3',5126,34962)
    assert len(v)<65536
    idx=base.append_acc(j,buf,tri.reshape(-1).astype('<u2'),'SCALAR',5123,34963)
    j['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':n},'indices':idx,'material':mat,'mode':4,'extras':{'reverseResearch':source,'representation':'Approximate modelled relief. Not a scan. No specimen number.'}})
    j.setdefault('extras',{})['sourcedReverse']={'source':source,'design':id,'notScan':True,'serialNumbersReconstructed':False,'normativeDiameterMm':32,'scaleCalibrated':False,'originalAttachmentPreserved':True}
    base.write(out,j,buf);print(id,len(v),len(tri),out.stat().st_size)
if __name__=='__main__':
    for id,(primitive,source) in DATA.items():build(id,primitive,source)

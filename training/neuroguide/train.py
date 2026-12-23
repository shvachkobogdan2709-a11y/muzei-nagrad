from pathlib import Path
import json,re,numpy as np
root=Path(__file__).parent
server=root.parent.parent/'supabase/functions/museum-neuroguide-own-test'
data=json.loads((root/'examples.json').read_text())
catalog=json.loads((server/'catalog.json').read_text())
classes=list(data['train']); names=[x['name'] for x in catalog.values()]
D,H=768,40
rng=np.random.default_rng(42)
def hash_(s):
    h=2166136261
    for ch in s:
        h=((h^ord(ch))*16777619)&0xffffffff
    return h%D
def features(s):
    v=np.zeros(D,np.float32)
    words=re.findall(r'[а-яa-z0-9]+',s.lower().replace('ё','е'))
    for w in words:
        t='^'+w+'$'
        v[hash_('w:'+w)]+=2
        for n in (2,3,4):
            for i in range(len(t)-n+1):v[hash_(t[i:i+n])]+=1
    norm=np.linalg.norm(v)
    return v/max(norm,1)
rows=[];ys=[]
for y,c in enumerate(classes):
    for text in data['train'][c]:
        # Only training templates are augmented with the names of museum objects.
        is_template='{award}' in text or '{other}' in text
        for i in range(18 if is_template else 5):
            def award():
                name=str(rng.choice(names))
                if i%6==0:return name
                if i%6==1:return re.sub(r'^орден |^медаль ','',name,flags=re.I).replace('«','').replace('»','')
                if i%6==2:return name.lower().replace('«','').replace('»','')
                if i%6==3:return 'эту награду'
                if i%6==4:return name
                return name.replace('Орден','ордена').replace('Медаль','медали')
            t=text.replace('{award}',award()).replace('{other}',award())
            if i%4==1:t='пожалуйста '+t
            if i%4==2:t='а '+t
            if i%4==3:t+=' пожалуйста'
            rows.append(features(t));ys.append(y)
X=np.stack(rows);Y=np.eye(len(classes),dtype=np.float32)[ys]
W1=rng.normal(0,.12,(D,H)).astype(np.float32);b1=np.zeros(H,np.float32)
W2=rng.normal(0,.12,(H,len(classes))).astype(np.float32);b2=np.zeros(len(classes),np.float32)
params=[W1,b1,W2,b2];mom=[np.zeros_like(x) for x in params];var=[np.zeros_like(x) for x in params]
step=0
for epoch in range(100):
    for ix in np.array_split(rng.permutation(len(X)),max(1,len(X)//48)):
        x=X[ix];y=Y[ix];a=np.tanh(x@W1+b1);z=a@W2+b2
        z-=z.max(axis=1,keepdims=True);p=np.exp(z);p/=p.sum(axis=1,keepdims=True)
        dz=(p-y)/len(ix);da=(dz@W2.T)*(1-a*a)
        grads=[x.T@da+0.00015*W1,da.sum(axis=0),a.T@dz+0.00015*W2,dz.sum(axis=0)]
        step+=1
        for i,(par,g) in enumerate(zip(params,grads)):
            mom[i]=.9*mom[i]+.1*g;var[i]=.999*var[i]+.001*g*g
            par-=.006*(mom[i]/(1-.9**step))/(np.sqrt(var[i]/(1-.999**step))+1e-8)
def predict(s):
    z=np.tanh(features(s)@W1+b1)@W2+b2
    p=np.exp(z-z.max());p/=p.sum();idx=int(p.argmax());return classes[idx],float(p[idx])
results=[]
for c,examples in data['val'].items():
    for q in examples:
        p,score=predict(q);results.append({'question':q,'expected':c,'predicted':p,'confidence':round(score,3)})
acc=sum(r['expected']==r['predicted'] for r in results)/len(results)
print('train rows',len(X),'holdout',len(results),'accuracy',round(acc,3))
for r in results:
    if r['expected']!=r['predicted']:print(r)
def numbers(a):return np.round(a.astype(float),5).tolist()
(server/'weights.json').write_text(json.dumps({'version':'museum-intent-2','dimensions':D,'hidden':H,'classes':classes,'w1':numbers(W1),'b1':numbers(b1),'w2':numbers(W2),'b2':numbers(b2)},separators=(',',':')))
stress=[]
for c,examples in data['challenge'].items():
    for q in examples:
        p,score=predict(q);stress.append({'question':q,'expected':c,'predicted':p,'confidence':round(score,3)})
stress_acc=sum(r['expected']==r['predicted'] for r in stress)/len(stress)
print('challenge',len(stress),'accuracy',round(stress_acc,3))
for r in stress:
    if r['expected']!=r['predicted']:print(r)
(root/'evaluation.json').write_text(json.dumps({'trainRows':len(X),'holdoutAccuracy':acc,'holdout':results,'challengeAccuracy':stress_acc,'challenge':stress},ensure_ascii=False,indent=2)+'\n')

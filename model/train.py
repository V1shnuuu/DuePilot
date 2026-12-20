"""Deterministic event simulation and time-separated ranking experiment."""
from datetime import date, timedelta
import argparse, json, math, statistics as st, random, hashlib, gzip, warnings
from collections import defaultdict,Counter
from pathlib import Path
import numpy as np
from sklearn.metrics import average_precision_score
from sklearn.linear_model import LogisticRegression
from sklearn.exceptions import ConvergenceWarning

base=Path(__file__).resolve().parent
cfg=json.loads((base/'manifest.json').read_text())
day=timedelta(days=1)
iso=date.fromisoformat
def generate(seed,buyers,start,end,mode):
    # Each stream has a stable purpose. Private profile variables never enter features.
    profile,cadence,money,behavior,gaps=[random.Random(seed*10+i) for i in range(5)]
    for b in range(buyers):
        kind=profile.randrange(5)
        tendency=profile.gauss(0,4)
        amount=profile.randint(100000,6000000)
        d=start+day*cadence.randrange(540 if mode!='thin' else 820)
        n=0
        while d<end:
            n+=1
            term=cadence.choice([7,14,21,30] if mode!='terms' else [5,9,45,60])
            due=d+day*term
            face=int(amount*math.exp(money.gauss(0,.45)))
            delay=behavior.gauss(-2,4)+tendency
            if kind==0: delay+=((25-due.day+14)%28-14)*.7
            if kind==1 and face<amount: delay-=5
            if kind==2 and face>amount*1.2: delay+=7
            if kind==4 and d.month in [10,11,12]: delay+=6
            if mode=='drift' and d.year==2026: delay-=tendency*1.8
            if mode=='low_delay': delay-=12
            paid=max(d,due+day*round(delay))
            part=kind==3 or behavior.random()<.09
            lag=gaps.randint(1,6) if mode=='delayed' else 0
            def alloc(at,value):return (at,at+lag*day,value)
            payments=([alloc(max(d,paid-7*day),face//2),alloc(paid,face-face//2)] if part else [alloc(paid,face)])
            yield dict(b=b,ref=f"S{b:04}-{n:03}",issue=d,due=due,face=face,alloc=payments,covered=gaps.random()>(.3 if mode=='gaps' else .025),hold=gaps.random()<.07,lag=lag)
            d+=day*cadence.randint(65 if mode=='thin' else 9,160 if mode=='thin' else 31)

def residual(i,at,known=True):
    return i['face']-sum(p for effective,seen,p in i['alloc'] if effective<at and (not known or seen<at))
def label(i,horizon):
    close=i['due']+day
    if not i['covered'] or close+i['lag']*day>horizon:return None
    return int(residual(i,close,False)>0)
def features(i,h,prior):
    t=i['issue']
    eligible=sorted([p for p in h if p['issue']<t and label(p,t)!=None],key=lambda r:(r['due'],r['ref']))
    if not eligible:return None
    outcomes=[label(p,t) for p in eligible]
    delays=[max(0,(p['alloc'][-1][0]-p['due']).days) for p in eligible if residual(p,t)==0]
    older=sum(residual(p,t)>0 for p in h if p['issue']<t and p['covered'])
    n=len(outcomes)
    return [math.log1p(n),(sum(outcomes)+5*prior)/(n+5),st.mean(outcomes[-3:]),st.median(delays) if delays else None, math.log1p(older),(i['due']-t).days,max(-2,min(2,math.log(i['face']/st.median(p['face'] for p in eligible)))),int(not delays)]
def rows(data,prior,lo,hi,observe,training=False):
    hist=defaultdict(list)
    result=[]
    counts=Counter()
    for i in data:
        t=i['issue']; h=hist[i['b']]
        if lo<=t<hi and (not training or i['b']%10):
            counts['issued']+=1
            y=label(i,observe)
            if y is None:counts['gap' if not i['covered'] else 'immature']+=1
            else:
                counts['mature']+=1;counts['positive']+=y
                if not h:counts['first']+=1
                x=features(i,h,prior)
                if x is None or x[0]<math.log1p(3):counts['sparse']+=1
                else:
                    review=max(t,i['due']-day*4)
                    while review.weekday()>4:review+=day
                    outstanding=residual(i,review)
                    if review>=i['due'] or i['hold'] or not outstanding:
                        counts['noOpportunity']+=1;review=None
                    result.append(dict(x=x,y=y,review=review,amount=outstanding,b=i['b'],ref=i['ref'],due=i['due'],issue=t))
        h.append(i)
    counts['covered']=len(result)
    counts['unseenBuyersCovered']=len({r['b'] for r in result if not r['b']%10})
    counts['unseenInvoicesCovered']=sum(1 for r in result if not r['b']%10)
    return result,dict(counts)

def numeric(y,s):
    y,s=np.array(y),np.array(s)
    bins=[]
    for k in range(5):
        m=np.minimum((s*5).astype(int),4)==k
        if m.any():bins.append([k+1,int(m.sum()),float(s[m].mean()),float(y[m].mean())])
    return dict(brier=float(np.mean((s-y)**2)),ap=float(average_precision_score(y,s)) if len(set(y))==2 else None,bins=bins,confusion=[int(np.sum((s>=.5)==a,where=y==b)) for a,b in [(1,1),(1,0),(0,1),(0,0)]])
def decide(y,picked):
    tp=sum(1 for a,b in zip(y,picked) if a and b);n=sum(picked);pos=sum(y)
    return dict(selected=n,tp=tp,fp=n-tp,fn=pos-tp,tn=len(y)-n-pos+tp,precision=tp/n if n else None,recall=tp/pos if pos else None)
def interval(values,seed,blocks=False):
    rng=np.random.default_rng(seed)
    arr=np.asarray(values,dtype=float)
    if not len(arr):return None
    if blocks:
        arr=np.array([arr[i:i+2].sum(axis=0) for i in range(0,len(arr),2)])
    samples=arr[rng.integers(len(arr),size=(cfg['decision']['bootstrap'],len(arr)))].sum(axis=1)
    return np.quantile(samples[:,0]/samples[:,1],[.025,.975]).tolist()
def report(rows,counts,model,transform,prior):
    y=[r['y'] for r in rows]
    preds=model.predict_proba(transform(rows))[:,1]
    groups=defaultdict(dict);clusters=defaultdict(lambda:[0,0])
    for r,p in zip(rows,preds):
        r.update(calendar=0,history=r['x'][1],model=float(p),prevalence=prior)
        pair=clusters[r['b']];pair[0]+=(p-r['y'])**2;pair[1]+=1
        if r['review']:
            g=groups[r['review']]
            old=g.get(r['b'])
            if not old or ties(r)<ties(old):g[r['b']]=r
    nums={s:numeric(y,[r[s] for r in rows]) for s in ['history','model','prevalence']}
    budget={};delta=[];versus=[];weeks=defaultdict(lambda:[0,0])
    for k in [1,3,5]:
        for constrained in [False,True]:
            days=[(d,list(g.values())) for d,g in sorted(groups.items()) if not constrained or len(g)>k]
            pop=[r for d,g in days for r in g]
            pos=sum(r['y'] for r in pop)
            stats={}
            for s in ['calendar','history','model']:
                chosen=[r for d,g in days for r in rank(g,s)[:k]]
                tp=sum(r['y'] for r in chosen)
                stats[s]=dict(tp=tp,selected=len(chosen),precision=tp/len(chosen) if chosen else None,recall=tp/pos if pos else None,exposurePaise=str(sum(r['amount'] for r in chosen if r['y'])))
            if k==5 and constrained:
                for d,g in days:
                    diff=sum(r['y'] for r in rank(g,'model')[:k])-sum(r['y'] for r in rank(g,'calendar')[:k])
                    delta.append([diff,k])
                    versus.append([sum(r['y'] for r in rank(g,'model')[:k])-sum(r['y'] for r in rank(g,'history')[:k]),k])
                    w=weeks[d.isocalendar()[:2]];w[0]+=diff;w[1]+=k
            budget[str(k)+('+' if constrained else '')]=dict(days=len(days),candidates=len(pop),positives=pos,stats=stats)
    # Use the actual constrained review sets, including the one-per-buyer rule.
    examples=[]
    for candidates in groups.values():
        if len(candidates)<=5:continue
        for place,r in enumerate(rank(candidates.values(),'model'),1):
            if (place<=5 and not r['y']) or (place>5 and r['y']):
                examples.append(dict(r,place=place,pool=len(candidates)))
    errors=[]
    for target in [0,1]:
        candidates=[r for r in examples if r['y']==target]
        if candidates:errors.append(sorted(candidates,key=lambda r:((1 if target else -1)*r['model'],r['ref']))[0])
    return dict(counts=counts,coveredPositive=sum(y),numeric=nums,budget=budget,errors=errors,dayCI=interval(delta,42),historyCI=interval(versus,42),blockCI=interval(list(weeks.values()),43,True),buyerLossCI=interval(list(clusters.values()),44),buyers=len(clusters),daily={str(d):len(g) for d,g in groups.items()})
def ties(r):return r['due'],-r['amount'],r['ref']
def rank(g,s):return sorted(g,key=lambda r:(-r[s],ties(r)))

def main():
    a=argparse.ArgumentParser()
    for k in ['seed','buyers','start','end']:a.add_argument('--'+k,type=type(cfg[k]),default=cfg[k])
    a.add_argument('--out',default='artifacts')
    args=a.parse_args()
    dst=Path(args.out);dst.mkdir(exist_ok=True,parents=True)
    def write(name,obj): (dst/(name+'.json')).write_text(json.dumps(obj,allow_nan=False,default=str,indent=2)+'\n',encoding='utf-8',newline='\n')
    def gen(seed,mode):return list(generate(seed,args.buyers,iso(args.start),iso(args.end),mode))
    data=gen(args.seed,'main')
    with gzip.GzipFile(filename=str(dst/'synthetic.jsonl.gz'),mode='wb',mtime=0) as f:
        for i in data:f.write((json.dumps(i,default=str)+'\n').encode())
    w=[iso(x) for x in cfg['windows'].values()]
    prior=st.mean(label(i,w[0]) for i in data if i['b']%10 and label(i,w[0])!=None)
    tr,tc=rows(data,prior,w[0],w[1],w[1],True)
    va,vc=rows(data,prior,w[1],w[2],w[2],True)
    def matrix(rr):return np.array([r['x'] for r in rr],float)
    m=matrix(tr);fill=np.nanmedian(m,axis=0)
    m=np.where(np.isnan(m),fill,m)
    mean=m.mean(0);scale=m.std(0);scale[scale<1e-12]=1
    def transform(rr):
        x=matrix(rr)
        return (np.where(np.isnan(x),fill,x)-mean)/scale
    warnings.simplefilter('error',ConvergenceWarning)
    models=[]
    for c in cfg['C']:
        clf=LogisticRegression(alpha=1/c,solver='lbfgs',max_iter=1000,tol=1e-8).fit(transform(tr),[r['y'] for r in tr])
        loss=np.mean((clf.predict_proba(transform(va))[:,1]-[r['y'] for r in va])**2)
        models.append((float(loss),c,clf))
    _,c,fit=min(models)
    val,pc=rows(data,prior,w[2],w[3],w[3],True)
    policy=report(val,pc,fit,transform,prior)
    s=policy['budget']['5+'];f=s['stats'];rule=cfg['decision']
    ok=bool(s['days']>=rule['minDays'] and s['candidates']>=rule['minCovered'] and 0<s['positives']<s['candidates'] and policy['dayCI'][0]>0 and f['model']['precision']>=f['history']['precision'])
    def evaluate(data):
        rr,counts=rows(data,prior,w[3],w[4],iso(args.end))
        return report(rr,counts,fit,transform,prior)
    test=evaluate(data)
    stress={mode:evaluate(gen(seed,mode)) for mode,seed in cfg['scenarios'].items()}
    for t in [test,stress['replicate']]:
        met=t['budget']['5+']['stats']
        if t['dayCI'] is None or t['dayCI'][0]<=0 or met['model']['precision']<met['history']['precision']:ok=False
    artifact=dict(version=cfg['version'],order=cfg['features'],prior=prior,fill=fill.tolist(),mean=mean.tolist(),scale=scale.tolist(),weights=fit.coef_[0].tolist(),offset=float(fit.intercept_[0]),threshold=float(np.quantile([r['model'] for r in val],.8)),enabled=ok,calibrated=False,seed=args.seed,windows=cfg['windows'])
    write('weights',artifact)
    fingerprint=hashlib.sha256((dst/'weights.json').read_bytes()).hexdigest()
    write('report',dict(artifact=fingerprint,source=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),version=cfg['version'],config=cfg,parameters=vars(args),generated=len(data),training=tc,selection=vc,grid=[[x,y] for x,y,_ in models],C=c,iterations=int(fit.n_iter_[0]),policy=policy,test=test,stress=stress,enabled=ok))
    golden=[]
    for r in val[:8]+[dict(x=[1.5,.6,.5,None,0,14,2,1]),dict(x=[0,0,0,0,0,99999,-2,0])]:
        factors=transform([r])[0]*fit.coef_[0]
        golden.append(dict(x=r['x'],contributions=factors.tolist(),logit=float(fit.decision_function(transform([r]))[0]),score=float(fit.predict_proba(transform([r]))[0,1])))
    write('golden',golden)
    print('Model enabled:',ok, 'policy',s,'test',test['budget']['5+'],test['dayCI'])
if __name__=='__main__':main()

# Independent recalculation of the paper's key results from the raw per-seed files. Shares no code with report.Rmd or paper.Rmd. Needs only numpy.
import csv,glob,itertools,collections,numpy as np
def rd(p):
    o=[]
    for f in sorted(glob.glob(p)):
        with open(f) as h: o+=[dict(r) for r in csv.DictReader(h)]
    return o
F=float; m=lambda v:(np.mean(v))
def ci(v,B=20000):
    v=np.array(v); r=np.random.default_rng(7); b=v[r.integers(0,len(v),(B,len(v)))].mean(1); return "%.3f [%.3f, %.3f] n=%d"%(v.mean(),*np.quantile(b,[.025,.975]),len(v))
def flip(d):
    d=np.array(d); n=len(d)
    if n<=20:
        s=np.zeros(1)
        for x in d: s=np.concatenate([s+x,s-x])
        return float(np.mean(np.abs(s)>=abs(d.sum())-1e-9))
    r=np.random.default_rng(3); c=0; B=200000
    for _ in range(20): c+=np.sum(np.abs((r.choice([-1,1],(B//20,n))*d).sum(1))>=abs(d.sum())-1e-9)
    return (c+1)/(B+1)
def by(rows,key,val,**w): return {int(r['seed']):F(r[val]) for r in rows if all(r[k]==v for k,v in w.items()) and r[val] not in('','NA')}
def diff(a,b): k=sorted(set(a)&set(b)); return [a[i]-b[i] for i in k]
C=[r for r in rd('results/confirm/*.csv') if r['cond']=='frozen']; S=lambda x:[F(r[x]) for r in C]
ok=lambda r: F(r['steady'])>=.8 and F(r['inf_lo'])>.5
print('SIMPLER learned',sum(map(ok,C)),'steady',ci(S('steady')),'inference all',ci(S('inference')),'inference in learners only',ci([F(r['inference']) for r in C if ok(r)]))
print('  per order',[round(m(S(o)),3) for o in('order2','order3','order4')])
print('BIOLOGICAL learned',end=' '); V=[r for r in rd('results/confirm2/frozen*.csv') if r['trials']=='48000']; print(sum(map(ok,V)),ci([F(r['steady']) for r in V]),ci([F(r['inference']) for r in V]))
print('\nLESIONS AFTER TRAINING, simpler: inference, change, p uncorrected | steady accuracy')
T=rd('results/lesion_test/*.csv'); I=by(T,0,'value',lesion='intact',measure='inference')
for l in sorted({r['lesion'] for r in T}):
    a=by(T,0,'value',lesion=l,measure='inference'); s=by(T,0,'value',lesion=l,measure='steady')
    if a and l!='intact': d=diff(a,I); print('  %-18s %.3f  %s  p=%.4f | %.3f'%(l,m(list(a.values())),ci(d),flip(d),m(list(s.values())) if s else -1))
print('  intact inference %.3f steady %.3f'%(m(list(I.values())),m(list(by(T,0,'value',lesion='intact',measure='steady').values()))))
print('\nLESIONS DURING TRAINING: learned / steady / inference')
G=collections.defaultdict(list); [G[r['lesion']].append(r) for r in rd('results/lesion_learn/*.csv')]
for l,r in sorted(G.items()): print('  %-18s %2d/%d  %.2f %.2f'%(l,sum(map(ok,r)),len(r),m([F(x['steady']) for x in r]),m([F(x['inference']) for x in r])))
print('\nBIOLOGICAL lesions after training'); L=rd('results/lesion2_test/*.csv'); I2=by(L,0,'inference',lesion='intact')
for l in sorted({r['lesion'] for r in L}-{'intact'}): d=diff(by(L,0,'inference',lesion=l),I2); print('  %-18s %s'%(l,ci(d)))
print('\nVALUE SPREAD'); U=rd('results/use_code/*.csv'); u=lambda a,t,k='transfer':by(U,0,k,arm=a,train=t)
P={}
for n,a,b in(('none grouped-mixed',('none','blocked'),('none','random')),('stable grouped-mixed',('stable','blocked'),('stable','random')),('replay grouped-mixed',('replay','blocked'),('replay','random')),('real-shuffled',('replay','blocked'),('shuffled','blocked'))):
    d=diff(u(*a),u(*b)); P[n]=flip(d); print('  %-22s %s p=%.5f'%(n,ci(d),P[n]))
o=sorted(P,key=P.get); h=0
for i,k in enumerate(o): h=max(h,min(1,(len(o)-i)*P[k])); print('    Holm',k,round(h,4))
print('  direct',ci(list(u('none','blocked','direct').values())),' hpc code',ci(list(u('none','blocked','hpc_code').values())),' pfc code',ci(list(u('none','blocked','pfc_code').values())))
g=u('none','blocked'); q=u('none','blocked','hpc_code'); k=sorted(g); print('  across seeds: r(code, spread) = %.2f'%np.corrcoef([q[i] for i in k],[g[i] for i in k])[0,1])
print('\nPREDICTIVE MAP'); M=rd('results/map_shift/*.csv'); print('  areas',{r['area'] for r in M},'changes',{r['change'] for r in M})
for a in sorted({r['area'] for r in M}): 
    z={c:by(M,0,'shift',area=a,change=c) for c in {r['change'] for r in M}}; print('  ',a,{c:round(m(list(v.values())),3) for c,v in z.items()})
print('\nGROUPING'); Q=rd('results/contiguity_confirm/*.csv')
for a in('hpc.time','pfc.time'): d=diff(by(Q,0,a,train='blocked'),by(Q,0,a,train='random')); print('  ',a,ci(list(by(Q,0,a,train='blocked').values())),'difference',ci(d),'p=%.6f'%flip(d),sum(x>0 for x in d))
print('\nNEW RULES'); N=rd('results/newrules/*.csv')
for c in sorted({r['cond'] for r in N}): print('  ',c,{k:round(m(list(by(N,0,'value',cond=c,measure=k).values())),2) for k in sorted({r['measure'] for r in N if r['cond']==c})})

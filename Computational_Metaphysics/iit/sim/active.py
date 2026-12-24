"""Are ACTIVE sensory units inside the subject, and does the main result of large.py depend on it?
A check made after concepts.py, where the subject mostly left out the active sensory unit.
Redraws the networks and states of large.py from their seeds. usage (from this folder): active.py"""
import csv, glob
from large import net, np

out = []
def print(*x, _p=print): _p(*x); out.append(" ".join(map(str, x)))
def med(x): return "%.3f [%.3f, %.3f] n=%d"%(*np.percentile(x,[50,25,75]),len(x)) if len(x) else "none"
ALL=[]
for f in sorted(glob.glob('../results/large_*.csv')):
    R={int(r['net']):r for r in csv.DictReader(open(f)) if r['cond']=='dead'}
    r0=next(iter(R.values())); v,a,h=map(int,r0['family'].split('+')); seed=int(r0['seed'])
    rng=np.random.default_rng([seed,v,a,h,77])
    for i in range(max(R)+1):
        lat,T=net(rng,v,a,h); s=[int(x) for x in rng.integers(0,2,v+a)]
        if i in R:
            r=R[i]; assert abs(float(r['lat'])-round(lat,4))<1e-9
            r['on']=set(i for i,x in enumerate(s) if x); r['ns']=v+a; ALL.append(r)
big=[r for r in ALL if int(r['size_h'])>=4]
for name,X in (('all',ALL),('size>=4',big)):
    on=sum(len(r['on']) for r in X); inn=sum(len(r['on']&set(map(int,r['main_h']))) for r in X)
    off=sum(r['ns']-len(r['on']) for r in X); offin=sum(len((set(range(r['ns']))-r['on'])&set(map(int,r['main_h']))) for r in X)
    print(name,len(X),'active sensory units inside subject %.1f%%'%(100*inn/on),'silent sensory units inside %.1f%%'%(100*offin/off))
for k in '10':
    X=[r for r in big if r['hub_in']==k]
    A=[r for r in X if r['on']&set(map(int,r['main_h']))]; B=[r for r in X if not r['on']&set(map(int,r['main_h']))]
    g=lambda Z:np.array([float(r['kept_soft']) for r in Z if r['kept_soft']])
    print('hub_in',k,'with active sensory unit in subject:',med(g(A)),'| none:',med(g(B)))
open('../results/active.md', 'w').write('# Active sensory units and the subject (larger networks)\n' + '\n'.join('- ' + x for x in out) + '\n')

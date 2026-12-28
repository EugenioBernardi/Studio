# Independent recalculation of amendment 16 from per-seed files (standard library only)
import csv,glob,random,statistics as st
R={}
for f in glob.glob('results/lookalike/*.csv'):
    for r in csv.DictReader(open(f)): R[r['kind'],int(r['seed'])]=r
def d(a,b,k,s): return [float(R[a,i][k])-float(R[b,i][k]) for i in s]
def show(n,x):
    random.seed(7); m=sorted(st.mean(random.choices(x,k=len(x))) for _ in range(10000)); o=abs(sum(x))
    p=(1+sum(abs(sum(v if random.random()<.5 else -v for v in x))>=o for _ in range(50000)))/50001
    print(f"{n}: {st.mean(x):.3f} [{m[250]:.3f}, {m[9750]:.3f}] above 0: {sum(v>0 for v in x)}/{len(x)} p~{p:.5f}")
S=range(61,81); A=range(61,101)
show('total .8-0',d('look80','random','transfer',S)); show('total .5-0',d('look50','random','transfer',S))
show('hpc .8-0',d('look80','random','transfer_hpc',S)); show('hpc grouped-mixed',d('blocked','random','transfer_hpc',A))
show('hpc look80 - grouped, seeds 61-80 (exploratory)',d('look80','blocked','transfer_hpc',S))
print('largest |total - (pfc+hpc)|',max(abs(float(r['transfer'])-float(r['transfer_pfc'])-float(r['transfer_hpc'])) for r in R.values()))

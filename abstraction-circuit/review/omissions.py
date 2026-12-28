# Checks suggested by the internal review: outcomes that were simulated but not reported in the paper.
import sys,io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('review/recompute.py').read())
print('1. STEADY ACCURACY after training, change from intact (paper reports inference only)')
b=by(T,0,'value',lesion='intact',measure='steady')
for l in('gate_open','gate_random','gate_closed','hpc_silenced','theta_off','all_frozen','fast_blocked','slow_frozen','codes_frozen','pfc_random_off'):
    d=diff(by(T,0,'value',lesion=l,measure='steady'),b); print('  %-16s %s p=%.5f worse in %d'%(l,ci(d),flip(d),sum(x<0 for x in d)))
b2=by(L,0,'steady',lesion='intact')
for l in('gates_open','gates_random','no_hippocampus','no_plasticity'): print('  biological %-14s %s'%(l,ci(diff(by(L,0,'steady',lesion=l),b2))))
lr={int(r['seed']) for r in C if ok(r)}
print('2. NEW STIMULI AND THIRD RULE, trained minus untrained circuits on the same trials')
def nr(c,k,only=None): return {s:v for s,v in by(N,0,'value',cond=c,measure=k).items() if only is None or s in only}
for a,k in(('A2','cross'),('A2','new_early'),('A2','new_steady'),('A2','old_steady'),('B','conf_inf'),('B','learned3')):
    for lab,o in(('18 learners',lr),('all 20',None)):
        x,y=nr(a+'_intact',k,o),nr(a+'_naive',k,o); d=diff(x,y); print('  %-3s %-10s %-11s trained %.3f untrained %.3f  diff %s p=%.4f'%(a,k,lab,m(list(x.values())),m(list(y.values())),ci(d),flip(d)))
print('3. AXIS REMOVAL, every version run'); 
for p in('results/lesion_test/*.csv','results/lesion_test2/*.csv','results/lesion_test3/*.csv'):
    A=rd(p)
    for l in sorted({r['lesion'] for r in A if 'axis' in r['lesion'] or 'pfc_context' in r['lesion'] or 'test2' in p or 'test3' in p}): print('  ',p.split('/')[1],l,{k:round(m(list(by(A,0,'value',lesion=l,measure=k).values())),3) for k in('inference','steady')},'n',len(by(A,0,'value',lesion=l,measure='inference')))

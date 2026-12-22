"""Download the Julich-Brain v3.1 source layers used by pack.py from EBRAINS (needs network).
usage: python fetch.py <raw_dir> <fsaverage6_dir>
needs: siibra==1.0.1a28 nibabel nilearn numpy pandas"""
import os, sys, json, shutil, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, nibabel as nib, siibra
import siibra.features as F
from nilearn.datasets import fetch_surf_fsaverage

RAW, FS = [a.rstrip('/') + '/' for a in sys.argv[1:3]]
os.makedirs(RAW + 'pm', exist_ok=True); os.makedirs(FS, exist_ok=True)
P = siibra.parcellations.get('julich 3.1')
PARC = 'https://raw.githubusercontent.com/FZJ-INM1-BDA/siibra-configurations/master/parcellations/julichbrain_v3_1.json'

def maps(space, kind, n=None):
    return next(m for m in siibra.maps if m.parcellation == P and m.space.name.startswith(space)
                and m.maptype.name == kind and (n is None or len(m.regions) == n))

def save(name, obj):
    with open(RAW + name, 'w') as f: json.dump(obj, f)
    print(name, flush=True)

index = lambda m: {r: [(i.volume, i.label, i.fragment) for i in ix] for r, ix in m._indices.items()}

def volumes():
    urllib.request.urlretrieve(PARC, RAW + 'parc.json')
    m = maps('MNI 152', 'LABELLED')                       # maximum probability map, one file per hemisphere
    for f in m.fragments: nib.save(m.fetch(fragment=f), f'{RAW}mpm_{f.split()[0]}.nii.gz')
    save('mpm_idx.json', index(m))
    nib.save(siibra.spaces.get('mni152').get_template().fetch(), RAW + 't1.nii.gz')

def surfaces():
    m = maps('free', 'LABELLED')
    for f in m.fragments: np.savez(f'{RAW}fslab_{f.split()[0]}.npz', **m.fetch(fragment=f))
    save('fs_idx.json', index(m))
    for path in fetch_surf_fsaverage('fsaverage6').values():
        if str(path).endswith('.gii.gz'): shutil.copy(path, FS)

def probability():
    m = maps('MNI 152', 'STATISTICAL', 454)               # 227 structures x 2 hemispheres
    items = [(r, ix[0].volume) for r, ix in m._indices.items()]
    def get(a):
        fn = f'{RAW}pm/{a[1]}.nii.gz'
        for k in range(4):
            if os.path.exists(fn): return
            try: nib.save(m.volumes[a[1]].fetch(), fn)
            except Exception as e: err = e
        if not os.path.exists(fn): raise RuntimeError(f'{a[0]}: {err!r}')
    with ThreadPoolExecutor(8) as ex: list(ex.map(get, items))
    save('pm_idx.json', dict(items))

def features():
    rec = []
    for f in F.get(P, F.molecular.ReceptorDensityFingerprint):
        d = f.data
        rec.append(dict(region=[r.name for r in f.anchor.regions], unit=f.unit, rec=list(d.index),
                        mean=d.iloc[:, 0].tolist(), std=d.iloc[:, 1].tolist() if d.shape[1] > 1 else None,
                        cols=list(map(str, d.columns)), urls=[str(x) for x in f.urls], ds=[x.name for x in f.datasets]))
    save('rec.json', rec)
    save('cell.json', [dict(region=[r.name for r in f.anchor.regions], name=f.name, desc=f.description[:300],
                            unit=getattr(f, 'unit', None), csv=f.data.to_csv(), ds=[x.name for x in f.datasets],
                            urls=[str(x) for x in f.urls]) for f in F.get(P, F.cellular.LayerwiseCellDensity)])
    for t in ('StreamlineCounts', 'FunctionalConnectivity'):
        f = next(x for x in F.get(P, getattr(F.connectivity, t)) if t == 'StreamlineCounts' or 'concatenated' in x.name)
        d = f.data; nm = lambda ax: [getattr(r, 'name', str(r)) for r in ax]
        d.index, d.columns = nm(d.index), nm(d.columns)
        d.to_pickle(f'{RAW}{t}.pkl'); print(t, f.name, flush=True)

if __name__ == '__main__':
    volumes(); surfaces(); probability(); features()

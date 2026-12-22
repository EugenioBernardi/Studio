"""Fill what Julich-Brain v3.1 does not chart with other open atlases -> site/data/ext_*.js
Julich-Brain always wins: these labels only go where its combined map is empty or a gap map.
usage: python pack_ext.py <raw_dir> <ext_dir> <site_data_dir>    (after pack.py; see fetch_ext.py)"""
import sys, json, gzip, base64
import numpy as np, nibabel as nib, SimpleITK as sitk
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
RAW, X, OUT = [a.rstrip('/') + '/' for a in sys.argv[1:4]]
SH, O = (193, 229, 193), np.array([-96, -132, -78])
BASE = len(json.load(open(RAW + 'regions.json'))['regions'])
G = np.stack(np.meshgrid(*[np.arange(s) for s in SH], indexing='ij'), -1) + O
RIGHT = G[..., 0] >= 0; SIDE = [~RIGHT, RIGHT]
data = lambda f: nib.load(f).get_fdata(dtype=np.float32)

def js(name): return np.frombuffer(gzip.decompress(base64.b64decode(open(OUT + name + '.js').read().split('"')[1])), dict(labels=np.uint16, surflab=np.uint8, pial=np.int16, faces=np.uint16)[name])
def dump(name, arr):
    b = base64.b64encode(gzip.compress(np.ascontiguousarray(arr).tobytes(), 9, mtime=0)).decode()
    open(f'{OUT}ext_{name}.js', 'w').write(f'(self.ATLAS_BIN=self.ATLAS_BIN||{{}}).ext_{name}="{b}";\n'); print(name, arr.shape, f'{len(b)/1e6:.2f} MB')

# MNI152NLin6Asym (FSL) -> MNI152NLin2009cAsym (Julich-Brain), TemplateFlow transform
tx = sitk.ReadTransform(X + 'xfm_6to2009c.h5')
D = sitk.GetArrayFromImage(sitk.TransformToDisplacementField(tx, sitk.sitkVectorFloat64, SH, (96., 132., -78.), (1., 1., 1.), (-1, 0, 0, 0, -1, 0, 0, 0, 1))).transpose(2, 1, 0, 3) * [-1, -1, 1]
Qc = {}
def warp(a, A):
    if A.tobytes() not in Qc: Qc[A.tobytes()] = (G + D - A[:3, 3]) @ np.linalg.inv(A[:3, :3]).T
    q = Qc[A.tobytes()]
    return ndi.map_coordinates(a.astype(np.float32), [q[..., k] for k in range(3)], order=1, mode='constant')

J = js('labels').reshape(SH, order='F').astype(int)
ALLN = [r['name'] for r in json.load(open(RAW + 'regions.json'))['regions']]
gapid = [i + 1 for i, n in enumerate(ALLN) if 'GapMap' in n]
GAP = np.isin(J & 255, gapid) & (J > 0); free = J == 0
R, E, L = [], [], np.zeros(SH, np.uint16)          # regions, probability maps, labels (id+1 + 1024*right)

def add(s, name, src, path, mask, prob=None, where=None, cover=0):
    """mask, prob: whole volumes or (left, right) pairs"""
    i = BASE + len(R); r = dict(id=i, s=s, name=name, src=src, path=path, leaf=True, parent=None, surf=False, cover=cover); pick = lambda m, k: m[k] if isinstance(m, tuple) else m & SIDE[k]
    for k, h in enumerate('LR'):
        m = pick(mask, k); w = m & (free if where is None else where) & (L == 0); L[w] = i + 1 + 1024 * k
        n = int(w.sum()); st = dict(vol=n, full=int(m.sum()))
        if n:
            c = G[w].mean(0); st['com'] = c.round(1).tolist(); st['at'] = G[w][((G[w] - c) ** 2).sum(1).argmin()].tolist()
        if prob is not None:
            p = prob[k] if isinstance(prob, tuple) else prob * SIDE[k]; pk = np.unravel_index(p.argmax(), SH)
            st.update(peak=G[pk].tolist(), pmax=round(float(p.max()), 3)); E.append((i, h, p))
        r[h] = st
    R.append(r); return r

# 1 hypothalamus: Neudorfer 2020, MNI152 2009b labels at 0.5 mm, sampled at 1 mm centres
hth = np.rint(data(X + 'hth_labels_0.5mm.nii.gz')).astype(int); q = (G - [-98, -134, -72]) * 2; ok = ((q >= 0) & (q < hth.shape)).all(-1)
H = np.zeros(SH, int); H[ok] = hth[tuple(q[ok].T)]
for l, s, n in [(19, 'MPO', 'Medial preoptic nucleus'), (47, 'SCN', 'Suprachiasmatic nucleus'), (45, 'SON', 'Supraoptic nucleus'), (21, 'PVN', 'Paraventricular nucleus'), (53, 'AHA', 'Anterior hypothalamic area'),
                (23, 'DPEH', 'Dorsal periventricular nucleus'), (31, 'Pe', 'Periventricular nucleus'), (29, 'ARC', 'Arcuate (infundibular) nucleus'), (27, 'VMH', 'Ventromedial nucleus'), (37, 'DMH', 'Dorsomedial nucleus'), (25, 'LH', 'Lateral hypothalamus'),
                (49, 'TMN', 'Tuberomammillary nucleus'), (51, 'PH', 'Posterior hypothalamic nucleus'), (9, 'MB', 'Mammillary body'), (7, 'MTT', 'Mammillothalamic tract')]:
    add(s, n + ' (Hypothalamus)' if l != 7 else n, 'hth', ['Hypothalamus'], (H == l + 1, H == l))      # odd = right in the source table

# 2 brainstem arousal nuclei: Harvard AAN v2, FSL MNI152
im = nib.load(X + 'aan_all.nii'); a = np.rint(im.get_fdata()).astype(int); 
def f(*v):   # keep the volume: nuclei of a few voxels would vanish at a fixed 50% threshold
    b = np.isin(a, v); w = warp(b, im.affine); return w >= max(np.sort(w, None)[-int(b.sum())], .05)
for v, s, n in [((7203,), 'PAG', 'Periaqueductal grey'), ((7201,), 'DR', 'Dorsal raphe'), ((7202,), 'MnR', 'Median raphe'), ((7204,), 'VTA', 'Ventral tegmental area')]: add(s, n, 'aan', ['Brainstem', 'Arousal nuclei'], f(*v))
for v, s, n in [(5, 'LC', 'Locus coeruleus'), (4, 'PBC', 'Parabrachial complex'), (6, 'PTg', 'Pedunculotegmental nucleus (PPN)'), (2, 'LDTg', 'Laterodorsal tegmental nucleus'), (3, 'mRt', 'Mesencephalic reticular formation'), (5.5, 'PnO', 'Pontis oralis (pontine reticular formation)')]:
    k = {5.5: 5, 5: 1}.get(v, v); add(s, n, 'aan', ['Brainstem', 'Arousal nuclei'], (f(7300 + k), f(7400 + k)))

# 3 basal ganglia and midline: CIT168, already in 2009c; their 25% threshold
c = data(X + 'cit168_prob.nii.gz'); am = np.where(c.max(-1) > .25, c.argmax(-1), -1); bg = ['Basal ganglia']
for k, s, n, p, cv in [(12, 'Hb', 'Habenula', ['Epithalamus'], 0), (5, 'GPi', 'Globus pallidus internus', bg, 0), (4, 'GPe', 'Globus pallidus externus', bg, 0), (0, 'Putamen', 'Putamen', bg, 1), (1, 'Caudate', 'Caudate nucleus', bg, 1)]:
    add(s, n, 'cit', p, am == k, c[..., k], cover=cv)

# 4 MASSP 2.0, on the 2009c grid from TemplateFlow
m = np.rint(data(X + 'massp.nii.gz')).astype(int)
for l, s, n, p, cv in [(34, 'SC', 'Superior colliculus', ['Midbrain'], 0), (32, 'IC', 'Inferior colliculus', ['Midbrain'], 0), (30, 'Claustrum', 'Claustrum', bg, 1), (21, 'Internal capsule', 'Internal capsule', ['White matter'], 1)]: add(s, n, 'massp', p, (m == l, m == l + 1), cover=cv)
add('Fornix', 'Fornix', 'massp', ['White matter'], m == 25)

# 5 cerebellar cortex: SUIT (Diedrichsen 2009), FSL MNI152
im = nib.load(X + 'suit_prob.nii'); P = im.get_fdata(dtype=np.float32); P = np.stack([warp(P[..., k], im.affine) for k in range(P.shape[3])], -1); lob = np.where(P.sum(-1) > .5, P.argmax(-1) + 1, 0)
hemi = [('I–IV', (1, 2)), ('V', (3, 4)), ('VI', (5, 7)), ('Crus I', (8, 10)), ('Crus II', (11, 13)), ('VIIb', (14, 16)), ('VIIIa', (17, 19)), ('VIIIb', (20, 22)), ('IX', (23, 25)), ('X', (26, 28))]
for s, (l, r) in hemi: add(('Lobule ' if s[0] != 'C' else '') + s, f'Cerebellar {"lobule " if s[0] != "C" else ""}{s}, hemisphere', 'suit', ['Cerebellar cortex', 'Hemisphere'], (lob == l, lob == r), (P[..., l - 1], P[..., r - 1]), cover=1)
for s, l in [('VI', 6), ('Crus II', 12), ('VIIb', 15), ('VIIIa', 18), ('VIIIb', 21), ('IX', 24), ('X', 27)]: add('Vermis ' + s, f'Cerebellar vermis {s}', 'suit', ['Cerebellar cortex', 'Vermis'], lob == l, P[..., l - 1], cover=1)

# 6 rest of the brainstem: Harvard-Oxford brain stem cut by two planes set on the notches of the 2009c T1
t = data(RAW + 't1.nii.gz'); t /= np.percentile(t[t > 0], 99.5)
bs = (np.rint(data(X + 'hospa_th25.nii.gz')) == 8) & (t > .55) & (lob == 0); y, z = G[..., 1], G[..., 2]; up = z > -21 - .24 * (y + 19); mid = z > -49 - .24 * (y + 30)
for s, n, b in [('Midbrain', 'Midbrain, remaining tissue', bs & up), ('Pons', 'Pons, remaining tissue', bs & mid & ~up), ('Medulla', 'Medulla oblongata', bs & ~mid)]: add(s, n, 'hos', ['Brainstem'], b, cover=1)

# 7 cortex inside the Julich gap maps: Harvard-Oxford, most probable parcel, parcels under 300 mm3 in both sides dropped
im = nib.load(X + 'hocpa_prob.nii.gz'); Q = im.get_fdata(dtype=np.float32); Q = np.stack([warp(Q[..., k], im.affine) for k in range(48)], -1)
ho = [l.split('\t')[1] for l in open(X + 'hocpa_prob.tsv').read().splitlines()[1:]]; assert len(ho) == 48
JS = [GAP & (J < 256), GAP & (J > 255)]; keep = list(range(48))
for _ in range(3):
    lab = np.full(SH, -1); g = Q[GAP][:, keep]; lab[GAP] = np.where(g.max(1) > 0, np.array(keep)[g.argmax(1)], -1)
    near = ndi.distance_transform_edt(lab < 0, return_distances=False, return_indices=True); lab[GAP] = lab[tuple(near)][GAP]
    keep = [k for k in keep if max((lab[b] == k).sum() for b in JS) >= 300]
print('gap voxels', GAP.sum(), 'parcels kept', len(keep))
lab[GAP & ~np.isin(lab, keep)] = -1; near = ndi.distance_transform_edt(lab < 0, return_distances=False, return_indices=True); lab[GAP] = lab[tuple(near)][GAP]
SHORT = {'Frontal Pole': 'Lateral frontal pole (rest)', 'Insular Cortex': 'Limen insulae (rest)', 'Superior Frontal Gyrus': 'Medial superior frontal (rest)', 'Middle Frontal Gyrus': 'Posterior middle frontal (rest)', 'Inferior Frontal Gyrus, pars triangularis': 'Pars triangularis (rest)',
    'Precentral Gyrus': 'Precentral (rest)', 'Temporal Pole': 'Temporal pole', 'Superior Temporal Gyrus, posterior division': 'Superior temporal, posterior (rest)', 'Middle Temporal Gyrus, anterior division': 'Middle temporal, anterior', 'Middle Temporal Gyrus, posterior division': 'Middle temporal, posterior',
    'Middle Temporal Gyrus, temporooccipital part': 'Middle temporal, temporo-occipital', 'Inferior Temporal Gyrus, anterior division': 'Inferior temporal, anterior', 'Inferior Temporal Gyrus, posterior division': 'Inferior temporal, posterior', 'Inferior Temporal Gyrus, temporooccipital part': 'Inferior temporal, temporo-occipital',
    'Supramarginal Gyrus, posterior division': 'Posterior supramarginal (rest)', 'Angular Gyrus': 'Angular (rest)', 'Lateral Occipital Cortex, superior division': 'Superior lateral occipital (rest)', 'Lateral Occipital Cortex, inferior division': 'Inferior lateral occipital (rest)', 'Intracalcarine Cortex': 'Anterior calcarine (rest)',
    'Juxtapositional Lobule Cortex (formerly Supplementary Motor Cortex)': 'SMA region (rest)', 'Subcallosal Cortex': 'Subcallosal (rest)', 'Paracingulate Gyrus': 'Paracingulate (rest)', 'Cingulate Gyrus, anterior division': 'Midcingulate / anterior cingulate (rest)', 'Cingulate Gyrus, posterior division': 'Posterior cingulate',
    'Precuneous Cortex': 'Precuneus (rest)', 'Cuneal Cortex': 'Cuneus (rest)', 'Frontal Orbital Cortex': 'Posterior orbitofrontal (rest)', 'Parahippocampal Gyrus, anterior division': 'Anterior parahippocampal (rest)', 'Parahippocampal Gyrus, posterior division': 'Posterior parahippocampal (rest)', 'Lingual Gyrus': 'Lingual (rest)',
    'Temporal Fusiform Cortex, anterior division': 'Anterior fusiform', 'Temporal Fusiform Cortex, posterior division': 'Posterior temporal fusiform (rest)', 'Supracalcarine Cortex': 'Supracalcarine (rest)'}
HOid = {}
for k in keep:
    n = ho[k]; s = SHORT[n]
    r = add(s, n.replace('Precuneous', 'Precuneus') + ' (part not charted by Julich-Brain)', 'hoc', ['Uncharted cortex, by gyrus'], tuple((lab == k) & b for b in JS), (Q[..., k] * SIDE[0], Q[..., k] * SIDE[1]), GAP); r['surf'] = True; HOid[k] = r['id']
assert not (GAP & (L == 0)).any()
dump('labels', L.ravel(order='F'))

# surface: only vertices that Julich labels as gap map
sl = js('surflab').astype(int); V = js('pial').reshape(-1, 3) / 100; F = js('faces').reshape(2, -1, 3); nv = len(sl) // 2; S = np.zeros(len(sl), np.uint16); S2 = np.stack([ndi.gaussian_filter(Q[..., k], 2) for k in keep], -1)
for k in (0, 1):
    v = slice(k * nv, (k + 1) * nv); g = np.isin(sl[v], gapid); p = (V[v] - O).T; W = np.stack([ndi.map_coordinates(S2[..., j], p, order=1, mode='nearest') for j in range(len(keep))], -1)
    e = np.concatenate([F[k][:, [0, 1]], F[k][:, [1, 2]], F[k][:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    for _ in range(6):
        N = W.copy(); np.add.at(N, e[:, 0], W[e[:, 1]]); W = N / (1 + np.bincount(e[:, 0], minlength=nv))[:, None]
    S[v] = np.where(g, np.array([HOid[j] for j in keep])[W.argmax(1)] + 1, 0)
dump('surflab', S)

pm, off, buf = {}, 0, []
for i, h, p in E:
    b = np.pad(p, [(0, s % 2) for s in SH]); s = [x // 2 for x in b.shape]; b = np.rint(b.reshape(s[0], 2, s[1], 2, s[2], 2).mean((1, 3, 5)) * 100).astype(np.uint8); b[b < 2] = 0
    w = np.argwhere(b)
    if not len(w): continue
    lo, hi = w.min(0), w.max(0) + 1; c = b[tuple(map(slice, lo, hi))]; pm[f'{i}{h}'] = [off, *lo.tolist(), *(hi - lo).tolist()]; off += c.size; buf.append(c.ravel(order='F').tobytes())
dump('pmaps', np.frombuffer(b''.join(buf), np.uint8))

mm, mv, mf, vo, fo = {}, [], [], 0, 0
for r in R:
    if r['surf']: continue
    for k, h in enumerate('LR'):
        b = L == r['id'] + 1 + 1024 * k
        if b.sum() < 4: continue
        w = np.argwhere(b); lo = w.min(0) - 3; pad = np.pad(b[tuple(slice(a, b_ + 1) for a, b_ in zip(w.min(0), w.max(0)))], 3).astype(float); big = r['cover']
        c_ = ndi.gaussian_filter(pad, .9 if big else .7); v, f_, _, _ = marching_cubes(c_, min(.5, c_.max() * .5), step_size=2 if b.sum() > 6000 else 1); v = v + lo + O
        mm[f"{r['id']}{h}"] = [vo, len(v), fo, len(f_)]; mv.append(v); mf.append(f_[:, ::-1]); vo += len(v); fo += len(f_)
assert max(len(v) for v in mv) < 65536
dump('meshv', np.rint(np.concatenate(mv) * 100).astype(np.int16)); dump('meshf', np.concatenate(mf).astype(np.uint16))

# neighbours in the filled map
T = np.where(L > 0, L, np.where(J > 0, (J & 255) + 1024 * (J >> 8), 0)); C = {}
for ax in range(3):
    a_ = np.take(T, range(SH[ax] - 1), ax); b_ = np.take(T, range(1, SH[ax]), ax); k = (a_ != b_) & (a_ > 0) & (b_ > 0) & (a_ >> 10 == b_ >> 10)
    for (p, q_), n in zip(*np.unique(np.stack([a_[k], b_[k]], 1), axis=0, return_counts=True)):
        for u, w in ((p, q_), (q_, p)): d = C.setdefault((int(u) & 1023) - 1, {}); j = (int(w) & 1023) - 1; d[j] = d.get(j, 0) + int(n)
for r in R: d = C.get(r['id'], {}); tot = sum(d.values()); r['nb'] = [q_ for q_, n in sorted(d.items(), key=lambda x: -x[1]) if n / tot > .03][:9]

# the same structure in Julich-Brain and in the MRI atlases: centre-to-centre offsets
def jm(*pat): ids = [i + 1 for i, n in enumerate(ALLN) if any(n.startswith(p) for p in pat)]; return np.isin(J & 255, ids) & (J > 0)
chk = {}
for key, pats, alts in [('STN', ['STN'], [('CIT168', am == 15), ('MASSP 2.0', np.isin(m, (3, 4))), ('Neudorfer 2020', np.isin(H, (13, 14)))]), ('NRp,NRm', ['NRp', 'NRm'], [('CIT168', am == 7), ('MASSP 2.0', np.isin(m, (7, 8))), ('Neudorfer 2020', np.isin(H, (17, 18)))]),
        ('SNC,SNR', ['SNC', 'SNR'], [('CIT168', np.isin(am, (6, 8))), ('MASSP 2.0', np.isin(m, (5, 6))), ('Neudorfer 2020', np.isin(H, (15, 16)))]), ('AcbM,AcbL', ['AcbM', 'AcbL'], [('CIT168', am == 2), ('MASSP 2.0', np.isin(m, (40, 41)))]), ('BST', ['BST'], [('Neudorfer 2020', np.isin(H, (33, 34)))]),
        ('ZI', ['ZI'], [('Neudorfer 2020', np.isin(H, (41, 42)))]), ('CGL', ['CGL'], [('MASSP 2.0', np.isin(m, (60, 61)))]), ('CGM', ['CGM'], [('MASSP 2.0', np.isin(m, (62, 63)))]), ('Ndentd,Ndentv', ['Ndent'], [('SUIT', np.isin(lob, (29, 30)))])]:
    b = jm(*pats); chk[key] = {}
    for k, h in enumerate('LR'):
        c0 = G[b & SIDE[k]].mean(0); chk[key][h] = dict(j=c0.round(1).tolist(), alt=[[n, G[x & SIDE[k]].mean(0).round(1).tolist(), round(float(np.linalg.norm(G[x & SIDE[k]].mean(0) - c0)), 1)] for n, x in alts])
    print(key, chk[key])
open(OUT + 'ext_regions.js', 'w').write('self.ATLAS_EXT=' + json.dumps(dict(regions=R, pmeta=pm, meshes=mm, check=chk), separators=(',', ':'), ensure_ascii=False).replace('},{"id"', '},\n{"id"') + ';\n')
for r in R: print(r['id'], r['s'], r['src'], *(f"{h} {r[h]['vol']}/{r[h]['full']} {r[h].get('com')}" for h in 'LR'))

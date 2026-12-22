"""HCP-1065 population tract atlas (Yeh 2022) -> site/data/tr_*.js
usage: python pack_tracts.py <ext_dir> <site_data_dir>   (after pack_ext.py; streamlines, volumes and the areas where each bundle ends)"""
import sys, os, re, json, gzip, base64, glob
import numpy as np, nibabel as nib
from scipy import ndimage as ndi
X, OUT = [a.rstrip('/') + '/' for a in sys.argv[1:3]]
SH, O = (193, 229, 193), np.array([-96, -132, -78]); NL, NP = 220, 20; rng = np.random.default_rng(1)
def js(n, t): return np.frombuffer(gzip.decompress(base64.b64decode(open(OUT + n + '.js').read().split('"')[1])), t)
def dump(name, arr):
    b = base64.b64encode(gzip.compress(np.ascontiguousarray(arr).tobytes(), 9, mtime=0)).decode()
    open(f'{OUT}{name}.js', 'w').write(f'(self.ATLAS_BIN=self.ATLAS_BIN||{{}}).{name}="{b}";\n'); print(name, arr.shape, f'{len(b)/1e6:.2f} MB')
PROB = dict(AF='Arcuate_Fasciculus', C_FPH='Cingulum_Frontal_Parahippocampal', C_FP='Cingulum_Frontal_Parietal', C_PHP='Cingulum_Parahippocampal_Parietal', C_PH='Cingulum_Parahippocampal', C_PO='Cingulum_Rarolfactory', FAT='Frontal_Aslant_Tract', IFOF='Inferior_Fronto_Occipital_Fasciculus',
    ILF='Inferior_Longitudinal_Fasciculus', MdLF='Middle_Longitudinal_Fasciculus', PAT='Parietal_Aslant_Tract', SLF1='Superior_Longitudinal_Fasciculus1', SLF2='Superior_Longitudinal_Fasciculus2', SLF3='Superior_Longitudinal_Fasciculus3', UF='Uncinate_Fasciculus', VOF='Vertical_Occipital_Fasciculus',
    CBT='Corticobulbar_Tract', CPT_F='Corticopontine_Tract_Frontal', CPT_P='Corticopontine_Tract_Parietal', CPT_O='Corticopontine_Tract_Occipital', CS_A='Corticostriatal_Tract_Anterior', CS_S='Corticostriatal_Tract_Superior', CS_P='Corticostriatal_Tract_Posterior', CST='Corticospinal_Tract',
    F='Fornix', OR='Optic_Radiation', RST='Reticulospinal_Tract', TR_A='Thalamic_Radiation_Anterior', TR_P='Thalamic_Radiation_Posterior', TR_S='Thalamic_Radiation_Superior')
# grey matter of the filled map, spread by up to 4 mm so that a fibre stopping at the white matter border finds its area
J = js('labels', np.uint16).astype(int); E = js('ext_labels', np.uint16).astype(int); M = np.where(E > 0, E, (J & 255) + 1024 * (J >> 8)).reshape(SH, order='F'); M[J.reshape(SH, order='F') * 0 + M == 0] = 0
REG = json.loads(open(OUT + 'ext_regions.js').read().split('=', 1)[1].rstrip().rstrip(';'))['regions']; skip = [r['id'] + 1 for r in REG if r['path'][0] == 'White matter' or r['s'] in ('Midbrain', 'Pons', 'Medulla')]
M[np.isin(M & 1023, skip)] = 0; dist, ind = ndi.distance_transform_edt(M == 0, return_indices=True); N = M[tuple(ind)]; N[dist > 4] = 0
sample = lambda s: (lambda d: s[0] if d[-1] == 0 else np.stack([np.interp(np.linspace(0, d[-1], NP), d, s[:, k]) for k in range(3)], 1))(np.r_[0, np.cumsum(np.linalg.norm(np.diff(s, axis=0), axis=1))])
T, P, B, off, lo_ = {}, [], [], 0, 0
for f in sorted(glob.glob(X + 'trk/**/*.trk.gz', recursive=True)):
    key = os.path.basename(f)[:-7]; b, h = (key[:-2], key[-1]) if key[-2:] in ('_L', '_R') else (key, 'B'); t = nib.streamlines.load(f).streamlines
    n = len(t); pick = np.sort(rng.permutation(n)[:min(n, 6000)]); S = [np.asarray(t[i]) for i in pick]
    ends = np.rint(np.array([[s[0], s[-1]] for s in S]) - O).astype(int); ends = np.clip(ends, 0, np.array(SH) - 1); lab = N[tuple(ends.reshape(-1, 3).T)]; u, c = np.unique(lab[lab > 0], return_counts=True); o = c.argsort()[::-1]
    e = [[int(u[i] & 1023) - 1, 'LR'[int(u[i] >> 10)], round(100 * int(c[i]) / len(S))] for i in o if c[i] / len(S) >= .02][:14]
    S = [s for s in S if len(s) > 1]; S = [S[i] for i in np.linspace(0, len(S) - 1, min(NL * (3 if b == 'CC' else 1), len(S))).astype(int)]; Q = np.rint(np.stack([sample(s) for s in S]) * 20).astype(np.int16)
    length = float(np.median([np.linalg.norm(np.diff(s, axis=0), axis=1).sum() for s in S])); d = Q.copy(); d[:, 1:] = np.diff(Q, axis=1); P.append(d.reshape(-1, 3))
    # volume at 2 mm: percent of subjects where the source gives it, otherwise the outline of the average bundle
    fp = [X + 'tract_prob/' + PROB[b] + ('' if h == 'B' else '_' + h) + '.nii.gz'] if b in PROB else [X + f'tract_prob/Corpus_Callosum_{k}.nii.gz' for k in ('Body', 'Forceps_Major', 'Forceps_Minor', 'Tapetum')] if b == 'CC' else []
    real = bool(fp); fp = fp or glob.glob(X + f'tract_avg/**/{key}.nii.gz', recursive=True); V = None
    for g in fp:
        im = nib.load(g); a = im.get_fdata(dtype=np.float32); q = np.argwhere(a > 0); w = a[tuple(q.T)]; z = np.floor((nib.affines.apply_affine(im.affine, q) - O) / 2 + .25).astype(int); vs = abs(np.linalg.det(im.affine[:3, :3]))
        v = np.zeros([s // 2 + 1 for s in SH]); np.add.at(v, tuple(z.T), w * vs / 8); V = v if V is None else np.maximum(V, v)
    V = np.minimum(V, 1); V = np.rint(V * 100).astype(np.uint8) if real else np.where(V > .25, 100, 0).astype(np.uint8); V[V < 5] = 0; w = np.argwhere(V); lo, hi = w.min(0), w.max(0) + 1; c_ = V[tuple(map(slice, lo, hi))]
    T[key] = dict(b=b, h=h, n=n, len=round(length), p=int(real), s=[off, len(S)], v=[lo_, *lo.tolist(), *(hi - lo).tolist()], vol=int((V >= 50).sum() * 8), e=e); off += len(S); lo_ += c_.size; B.append(c_.ravel(order='F').tobytes())
    print(key, n, len(S), 'prob' if real else 'outline', T[key]['vol'], [(x[0], x[1], x[2]) for x in e[:4]])
dump('tr_lines', np.concatenate(P)); dump('tr_maps', np.frombuffer(b''.join(B), np.uint8))
open(OUT + 'tracts.js', 'w').write('self.ATLAS_TRACTS=' + json.dumps(dict(np=NP, t=T), separators=(',', ':')).replace('},"', '},\n"') + ';\n')

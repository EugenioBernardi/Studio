"""Whole atlases shown one at a time on the slices, next to the combined map -> site/data/layers.js, ly_*.js
usage: python pack_layers.py <ext_dir> <site_data_dir>"""
import sys, json, gzip, base64, csv
import numpy as np, nibabel as nib, SimpleITK as sitk
from scipy import ndimage as ndi
X, OUT = [a.rstrip('/') + '/' for a in sys.argv[1:3]]
SH, O = (193, 229, 193), np.array([-96, -132, -78]); G = np.stack(np.meshgrid(*[np.arange(s) for s in SH], indexing='ij'), -1).astype(np.float32) + O
def dump(name, arr):
    b = base64.b64encode(gzip.compress(np.ascontiguousarray(arr).tobytes(), 9, mtime=0)).decode(); open(f'{OUT}{name}.js', 'w').write(f'(self.ATLAS_BIN=self.ATLAS_BIN||{{}}).{name}="{b}";\n'); print(name, f'{len(b)/1e6:.2f} MB')
tx = sitk.ReadTransform(X + 'xfm_6to2009c.h5')
D = sitk.GetArrayFromImage(sitk.TransformToDisplacementField(tx, sitk.sitkVectorFloat64, SH, (96., 132., -78.), (1., 1., 1.), (-1, 0, 0, 0, -1, 0, 0, 0, 1))).transpose(2, 1, 0, 3) * [-1, -1, 1]
def near(a, A, w): q = np.rint((G + (D if w else 0) - A[:3, 3]) @ np.linalg.inv(A[:3, :3]).T).astype(int); ok = ((q >= 0) & (q < a.shape)).all(-1); o = np.zeros(SH, int); o[ok] = a[tuple(q[ok].T)]; return o
lay = {}
def put(k, a, names):
    u = [int(v) for v in np.unique(a) if v]; L = np.zeros(int(a.max()) + 1, np.uint16); L[u] = range(1, len(u) + 1); a = L[a]; lay[k] = [names[v] for v in u]; dump('ly_' + k, (a.astype(np.uint8) if len(u) < 256 else a).ravel(order='F')); print(k, len(u), lay[k][:6])
cap = lambda s: s[:1].upper() + s[1:]
# FreeSurfer hippocampal subfields and amygdala nuclei (Iglesias 2015, Saygin 2017), MNI 2009c symmetric, 0.25 mm probabilities
nm = [l.strip().split(',') for l in open(X + 'fs_hippoamyg.names.txt') if ',' in l]; ids = [int(a) for a, _ in nm]; names = {int(a): cap(b.replace('-', ' ').replace('transitio', 'transition').replace('GC ML DG', 'Dentate gyrus (GC-ML)').replace('molecular_layer_HP', 'Molecular layer').replace('_', ' ')) for a, b in nm}; out = np.zeros(SH, int)
for h in ('left', 'right'):
    im = nib.load(X + f'fs_hippoamyg.{h}.nii.gz'); P = np.asarray(im.dataobj, np.float32); P = np.stack([ndi.uniform_filter(P[..., k], 4) for k in range(P.shape[3])], -1); a = P.argmax(-1); a[P[..., 1:].sum(-1) < .5] = 0
    w = near(np.array(ids)[a], im.affine, 0); out = np.where(w > 0, w, out)
put('fsh', out, names)
im = nib.load(X + 'buckner7.nii'); a = np.rint(im.get_fdata()).astype(int); a = a[..., 0] if a.ndim == 4 else a; put('buc', near(a, im.affine, 1), {i + 1: n for i, n in enumerate(['Visual', 'Somatomotor', 'Dorsal attention', 'Ventral attention (salience)', 'Limbic', 'Frontoparietal control', 'Default mode'])})
im = nib.load(X + 'nettekoven32.nii'); a = np.rint(im.get_fdata()).astype(int); a = a[..., 0] if a.ndim == 4 else a; dom = dict(M='motor', A='action', D='multiple demand', S='socio-linguistic-spatial')
lut = {int(l.split()[0]): l.split()[-1] for l in open(X + 'nettekoven32.lut') if l.strip() and l.split()[0] != '0'}; put('net', near(a, im.affine, 1), {k: f'{v[:-1]} ({dom[v[0]]}), {dict(L="left", R="right")[v[-1]]}' for k, v in lut.items()})
T = {int(float(r['annotation_value'])): cap(r['name'].replace('  ', ' ').strip()) for r in csv.DictReader(open(X + 'homba.csv')) if r['annotation_value']}
for k, f in (('hmb', 'allen_hmba_bg'), ('ahr', 'allen_ahra2_sub')): im = nib.load(X + f + '.nii.gz'); put(k, near(np.rint(im.get_fdata(dtype=np.float32)).astype(int), im.affine, 1), T)
# NextBrain, most probable label; one side, mirrored
im = nib.load(X + 'nextbrain_argmax.nii.gz'); a = np.rint(np.asarray(im.dataobj)[..., 0]).astype(int); g = G.copy(); g[..., 0] = -np.abs(g[..., 0]); q = np.rint((g - im.affine[:3, 3]) / .2).astype(int); ok = ((q >= 0) & (q < a.shape)).all(-1); o = np.zeros(SH, int); o[ok] = a[tuple(q[ok].T)]
N = {}
for l in open(X + 'nextbrain_lut.txt'):
    x = l.split()
    if len(x) > 5 and x[0].isdigit(): N[int(x[0])] = cap(x[1].replace('ctx-rh-', 'cortex, ').replace('__', ', ').replace('_', ' ').replace('dicussation', 'decussation').replace('hth', 'hypothalamus').replace('pva', 'cerebellar cortex'))
import re; N = {k: re.sub(r'\b(ca[1-4]|sth|md|va|vl|vlc|vpm|coa)\b', lambda x: x[0].upper(), v).replace('meynert', 'Meynert').replace('of forel', 'of Forel').replace('iii of', 'III of') for k, v in N.items()}
o[o == 611] = 0; o[o == 7] = 0; put('nxb', o, N)
open(OUT + 'layers.js', 'w').write('self.ATLAS_LAYERS=' + json.dumps(lay, separators=(',', ':'), ensure_ascii=False) + ';\n')

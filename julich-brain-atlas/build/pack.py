"""Pack Julich-Brain v3.1 source layers (see fetch.py) into the browser data files.
usage: python pack.py <raw_dir> <fsaverage6_dir> <site_data_dir>"""
import sys, os, json, gzip, base64, re, csv
import numpy as np, nibabel as nib, pandas as pd
from concurrent.futures import ProcessPoolExecutor
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
from nilearn.surface import load_surf_mesh, load_surf_data
RAW, FS, OUT = [a.rstrip('/') + '/' for a in sys.argv[1:4]]
H = ['left', 'right']
J = lambda f: json.load(open(RAW + f))
mi, pi, fi = J('mpm_idx.json'), J('pm_idx.json'), J('fs_idx.json')
names = [r[:-5] for r in pi if r.endswith(' left')]
parents = [r[:-5] for r in mi if r.endswith(' left') and r not in pi]
ALL = names + parents                      # 227 structures + 12 merged parents
ix = {n: i for i, n in enumerate(ALL)}

def dump(name, arr):
    b = base64.b64encode(gzip.compress(np.ascontiguousarray(arr).tobytes(), 9, mtime=0)).decode()
    open(OUT + name + '.js', 'w').write(f'(self.ATLAS_BIN=self.ATLAS_BIN||{{}}).{name}="{b}";\n')
    print(name, arr.dtype, arr.shape, f'{len(b)/1e6:.2f} MB', flush=True)

def pm(job):
    """probability map -> 2 mm block mean, percent, cropped to its bounding box + stats at 1 mm"""
    n, h = job
    im = nib.load(f"{RAW}pm/{pi[n+' '+h]}.nii.gz"); a = im.get_fdata(dtype=np.float32); A = im.affine
    pk = np.unravel_index(a.argmax(), a.shape); peak = [round(float(x)) for x in (A @ [*pk, 1])[:3]]
    st = dict(peak=peak, pmax=round(float(a.max()), 3), evol=round(float(a.sum())))
    b = np.pad(a, [(0, s % 2) for s in a.shape]); s = [x // 2 for x in b.shape]
    b = b.reshape(s[0], 2, s[1], 2, s[2], 2).mean((1, 3, 5)); q = np.rint(b * 100).astype(np.uint8)
    w = np.argwhere(q > 0); lo, hi = w.min(0), w.max(0) + 1
    c = q[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]]
    return st, lo.tolist(), (hi - lo).tolist(), c.ravel(order='F').tobytes()

def main():
    ims = {h: nib.load(f'{RAW}mpm_{h}.nii.gz') for h in H}; A = ims['left'].affine
    lab = np.zeros(ims['left'].shape, np.uint16)
    for k, h in enumerate(H):
        m = np.rint(ims[h].get_fdata()).astype(int); lut = np.zeros(m.max() + 1, np.uint16)
        for r, v in mi.items():
            if r.endswith(' ' + h): lut[v[0][1]] = ix[r[:-len(h) - 1]] + 1 + 256 * k
        lab = np.where(m > 0, lut[m], lab).astype(np.uint16)
    dump('labels', lab.ravel(order='F'))
    t = nib.load(RAW + 't1.nii.gz').get_fdata(); t = np.clip(t / np.percentile(t[t > 0], 99.5), 0, 1)
    dump('t1', (np.rint(t * 63) * 4).astype(np.uint8).ravel(order='F'))

    jobs = [(n, h) for n in names for h in H]
    with ProcessPoolExecutor() as ex: P = list(ex.map(pm, jobs, chunksize=8))
    pmeta, off = {}, 0; S = {n: {'L': {}, 'R': {}} for n in ALL}
    for (n, h), (st, lo, d, b) in zip(jobs, P):
        pmeta[f"{ix[n]}{h[0].upper()}"] = [off, *lo, *d]; off += len(b); S[n][h[0].upper()].update(st)
    dump('pmaps', np.frombuffer(b''.join(x[3] for x in P), np.uint8))

    vals, cnt = np.unique(lab, return_counts=True)
    com = ndi.center_of_mass(np.ones_like(lab, np.uint8), lab, vals)
    for v, c, m in zip(vals, cnt, com):
        if v: S[ALL[(v & 255) - 1]]['LR'[v >> 8]].update(vol=int(c), com=[round(float(x), 1) for x in (A @ [*m, 1])[:3]])
    # landing point: the labelled voxel nearest to the centre of mass (folded areas often do not contain their own centre)
    for v, o in enumerate(ndi.find_objects(lab.astype(np.int32)), 1):
        if o is None: continue
        w = np.argwhere(lab[o] == v) + [s.start for s in o]; d = ((w - w.mean(0)) ** 2).sum(1)
        S[ALL[(v & 255) - 1]]['LR'[v >> 8]]['at'] = [int(x) for x in (A @ [*w[d.argmin()], 1])[:3]]
    # contact neighbours: voxel faces within 2 mm along each axis
    C = {}
    for ax in range(3):
        for s in (1, 2):
            a = np.take(lab, range(lab.shape[ax] - s), ax); b = np.take(lab, range(s, lab.shape[ax]), ax)
            k = (a != b) & (a > 0) & (b > 0) & ((a >> 8) == (b >> 8))
            for (x, y), c in zip(*np.unique(np.stack([a[k], b[k]], 1), axis=0, return_counts=True)):
                for p, q in ((x, y), (y, x)):
                    p, q = (int(p) & 255) - 1, (int(q) & 255) - 1; C.setdefault(p, {}); C[p][q] = C[p].get(q, 0) + int(c)
    for p, d in C.items():
        tot = sum(d.values()); S[ALL[p]]['nb'] = [q for q, c in sorted(d.items(), key=lambda z: -z[1]) if c / tot > .03][:9]

    # cortical surface, fsaverage6; MNI305 -> MNI152 affine (FreeSurfer CoordinateSystems)
    M = np.array([[.9975, -.0073, .0176, -.0429], [.0146, 1.0009, -.0024, 1.5496], [-.0130, -.0093, .9971, 1.1840]])
    vp, vi, lb, su, fc = [], [], [], [], []
    for k, h in enumerate(H):
        p = load_surf_mesh(f'{FS}pial_{h}.gii.gz'); q = load_surf_mesh(f'{FS}infl_{h}.gii.gz').coordinates
        x = p.coordinates @ M[:, :3].T + M[:, 3]; vp.append(x)
        q = q * 0.82; q = q - [(q[:, 0].max() if k == 0 else q[:, 0].min()), 0, 0] + [(-2 if k == 0 else 2), 0, 0]; vi.append(q + [0, x[:, 1].mean(), x[:, 2].mean()])
        l = np.load(f'{RAW}fslab_{h}.npz')['labels'][:len(x)].astype(int); lut = np.zeros(l.max() + 1, int)
        for r, v in fi.items():
            if r.endswith(' ' + h): lut[v[0][1]] = ix[r[:-len(h) - 1]] + 1
        lb.append(lut[np.maximum(l, 0)]); su.append(np.clip(load_surf_data(f'{FS}sulc_{h}.gii.gz') * 8, -127, 127)); fc.append(p.faces)
    q16 = lambda v: np.rint(np.concatenate(v) * 100).astype(np.int16)
    dump('pial', q16(vp)); dump('infl', q16(vi)); dump('surflab', np.concatenate(lb).astype(np.uint8))
    dump('sulc', np.concatenate(su).astype(np.int8)); dump('faces', np.concatenate(fc).astype(np.uint16))
    onsurf = {r[:-5] for r in fi if r.endswith(' left')}

    # meshes for every MPM structure that has no surface label
    mv, mf, mm, vo, fo = [], [], {}, 0, 0
    for n in ALL:
        if n in onsurf: continue
        for k, h in enumerate('LR'):
            b = lab == ix[n] + 1 + 256 * k
            if not b.any(): continue
            w = np.argwhere(b); lo = w.min(0) - 3; hi = w.max(0) + 4; c = b[tuple(map(slice, lo, hi))].astype(float)
            c = ndi.gaussian_filter(ndi.zoom(c, 1, order=0), .7); lev = min(.5, c.max() * .5)
            v, f, _, _ = marching_cubes(c, lev); v = v + lo + A[:3, 3]
            mm[f'{ix[n]}{h}'] = [vo, len(v), fo, len(f)]; mv.append(v); mf.append(f[:, ::-1]); vo += len(v); fo += len(f)
    dump('meshv', q16(mv)); dump('meshf', np.concatenate(mf).astype(np.uint16))

    # connectivity (HCP, 200 subjects, group mean) ordered as mpm order below
    order = [r for r in mi]; conn = [[ix[r.rsplit(' ', 1)[0]], r.rsplit(' ', 1)[1][0].upper()] for r in order]
    sc = pd.read_pickle(RAW + 'StreamlineCounts.pkl').loc[order, order].values; f = pd.read_pickle(RAW + 'FunctionalConnectivity.pkl').loc[order, order].values
    dump('sc', np.rint(np.log10(1 + sc) * 40).astype(np.uint8))       # log10(1+n)*40
    dump('fc', np.where(np.isnan(f), -128, np.rint(np.nan_to_num(f) * 100)).astype(np.int8))

    rec = {}
    for r in J('rec.json'):
        n = r['region'][-1].replace('TE', 'Te'); ds = r['ds'][-1]
        if len(r['rec']) < 10: continue        # superseded v1.0 hippocampal sets
        what = re.sub(r'Density measurements of different receptors for |\[.*', '', r['ds'][0]).strip()
        if what.startswith('stratum mol') or what.startswith('stratum cell'): continue
        rec.setdefault(ix[n], []).append(dict(w=what, r=r['rec'], m=r['mean'], s=[None if x != x else x for x in r['std']], u=r['urls'][0]))
    cell = {}
    from io import StringIO
    for c in J('cell.json'):
        d = pd.read_csv(StringIO(c['csv'])); g = d.groupby('layername', sort=False)['density']
        d2 = d.sort_values('layer').groupby('layername', sort=False).density
        cell[ix[c['region'][-1]]] = dict(l=list(d2.mean().index), m=[round(x, 1) for x in d2.mean()], s=[round(x, 1) for x in d2.std()], n=int(g.size().max()), u=c.get('urls', [''])[0])

    rgb = {}
    def walk(r, path):
        k = r['name'].replace(' - left hemisphere', '').replace(' - right hemisphere', '')
        if r.get('rgb') and k in ix: rgb[k] = r['rgb']
        if k in ix: S[k].setdefault('path', [x for x in path if x != k])
        for c in r.get('children') or []: walk(c, path + [k])
    for r in J('parc.json')['regions']: walk(r, [])
    par = {}
    for n in names:
        if n + ' left' in mi: continue
        b = re.match(r'(Area )?(\w+)\.', n).group(1, 2); pre = (b[0] or '') + b[1] + ' '
        q = [i for i in parents if i.startswith(pre)]; par[n] = ix[q[0]]
    out = [dict(id=i, name=n, rgb=rgb.get(n) or rgb.get(ALL[par[n]] if n in par else n), leaf=n in names, parent=par.get(n), surf=n in onsurf,
                rec=rec.get(i), cell=cell.get(i), **S[n]) for i, n in enumerate(ALL)]
    json.dump(dict(regions=out, pmeta=pmeta, meshes=mm, conn=conn), open(RAW + 'regions.json', 'w'))
    open(OUT + 'regions.js', 'w').write('self.ATLAS=' + json.dumps(dict(regions=out, pmeta=pmeta, meshes=mm, conn=conn), separators=(',', ':')).replace('},{"id"', '},\n{"id"') + ';\n')
    print('missing rgb', [r['name'] for r in out if not r['rgb']], 'nopath', [r['name'] for r in out if 'path' not in r], 'rec', len(rec), 'cell', len(cell))
if __name__ == '__main__': main()

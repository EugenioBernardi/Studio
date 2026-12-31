"""Offline helper (not part of the page build): draws the plate outlines.

Reads the fsaverage pial and white surfaces, sulcal depth and Desikan-Killiany labels
(TemplateFlow, tpl-fsaverage, den-41k) and writes src/anatomy.json with SVG
paths in millimetre-scaled view coordinates plus label centroids.

Usage: python make_anatomy.py <dir with the *.gii files> <out.json>
"""
import json, sys
import nibabel as nib
import numpy as np
from scipy.ndimage import gaussian_filter, binary_fill_holes, label as cc
from skimage.draw import polygon
from skimage.measure import find_contours, approximate_polygon

src, out = sys.argv[1], sys.argv[2]
RES = 5  # px per mm while rasterising
NAMES = {7:'fusiform',8:'inferiorparietal',11:'lateraloccipital',15:'middletemporal',18:'parsopercularis',19:'parsorbitalis',20:'parstriangularis',22:'postcentral',24:'precentral',28:'superiorfrontal',30:'superiortemporal',31:'supramarginal',33:'temporalpole',34:'transversetemporal',35:'insula',29:'superiorparietal',21:'pericalcarine',1:'bankssts',9:'inferiortemporal'}

def load(h):
    g = nib.load(f'{src}/{h}-den-41k_pial.surf.gii')
    v, f = g.agg_data('pointset'), g.agg_data('triangle')
    s = nib.load(f'{src}/{h}-den-41k_sulc.shape.gii').agg_data()
    l = nib.load(f'{src}/{h}-atlas-Desikan2006_seg-aparc_den-41k_dseg.label.gii').agg_data()
    w = nib.load(f'{src}/{h}-den-41k_white.surf.gii').agg_data('pointset')
    return v, f, s, l, w

def render(v, f, s, l, horiz, depth, frame=None):
    # horiz: +1 puts anterior on the right, -1 on the left; depth: bigger = nearer to viewer
    x = horiz * v[:, 1]; y = -v[:, 2]
    if frame is None: x0, y0 = x.min() - 3, y.min() - 3
    else: x0, y0 = frame[:2]
    X, Y = (x - x0) * RES, (y - y0) * RES
    W, H = int(X.max()) + 3 * RES, int(Y.max()) + 3 * RES
    if frame is not None: H, W = frame[2]
    zb = np.full((H, W), -1e9); S = np.zeros((H, W)); L = np.zeros((H, W), int)
    for t in f:
        rr, cc_ = polygon(Y[t], X[t], (H, W))
        if len(rr) == 0: continue
        z = depth[t].mean(); m = z > zb[rr, cc_]
        rr, cc_ = rr[m], cc_[m]
        zb[rr, cc_] = z; S[rr, cc_] = s[t].mean(); L[rr, cc_] = np.bincount(l[t]).argmax()
    return x0, y0, zb > -1e8, S, L

def paths(img, level, tol, minpts, minarea=0):
    d = []
    for c in find_contours(np.pad(img, 1), level):
        if len(c) < minpts: continue
        a = .5 * abs(np.dot(c[:-1, 0], c[1:, 1]) - np.dot(c[1:, 0], c[:-1, 1]))
        if a < minarea * RES * RES: continue
        c = approximate_polygon(c - 1, tol)
        d.append('M' + 'L'.join(f'{p[1]/RES:.1f} {p[0]/RES:.1f}' for p in c[:-1]) + 'Z')
    return ''.join(d)

res = {'source': 'fsaverage pial surface, den-41k, TemplateFlow', 'views': {}, 'centroids': {}}
for key, h, horiz, sgn in [('latL','L',-1,-1), ('medL','L',1,1), ('latR','R',1,1)]:
    v, f, s, l, w = load(h)
    x0, y0, mask, S, L = render(v, f, s, l, horiz, sgn * v[:, 0])
    mask = binary_fill_holes(mask)
    # Outline from the pial surface; sulcal shading from the white surface, where sulci are open.
    _, _, m2, S2, _ = render(w, f, s, l, horiz, sgn * w[:, 0], (x0, y0, mask.shape))
    g = np.where(m2, gaussian_filter(S2, 1.6), -1)
    wall = (L == 0) | (L == 4)
    res['views'][key] = {'x0': float(x0), 'y0': float(y0), 'horiz': horiz,
        'w': mask.shape[1] / RES, 'h': mask.shape[0] / RES,
        'outline': paths(gaussian_filter(mask.astype(float), 3), .5, 0.5, 200, 200),
        'sulci': paths(g, 0.0, 0.6, 40, 8), 'deep': paths(g, 0.45, 0.6, 30, 5)}
    if key == 'medL':
        n, k = cc(gaussian_filter((wall & mask).astype(float), 2) > .5)
        big = n == (np.bincount(n.ravel())[1:].argmax() + 1)
        res['views'][key]['wall'] = paths(gaussian_filter(big.astype(float), 2), .5, 1.0, 100, 50)
    if key.startswith('lat'):
        for i, nm in NAMES.items():
            p = v[l == i]
            res['centroids'][f'{h}.{nm}'] = [round(float(a), 1) for a in p.mean(0)]
json.dump(res, open(out, 'w'))
print({k: {a: (len(b) if isinstance(b, str) else b) for a, b in d.items()} for k, d in res['views'].items()})
for k, c in res['centroids'].items(): print(k, c)

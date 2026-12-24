"""Ensemble test: healthy but silent hub versus dead hub, same activity, same drive.
usage: lesion.py FORMALISM SEED N_NETS OUT.csv

Each net: units 0,1 (sense V), 2,3 (sense A), 4 (hub), random positive weights. The hub is silent
(state 0) in both conditions, so units 0-3 have the same state, the same inputs and the same
next-state probabilities. Only P(hub on) differs: normal (healthy) or 0 (dead)."""
import csv, sys
from hub import np, phi_table, structure, recursive, oneshot, VIS, AUD, HUB


def net(rng):
    lat = 0.0 if rng.random() < 0.25 else rng.uniform(0, 1)     # a quarter are pure star networks
    scale = np.zeros((5, 5))
    scale[:4, :4] = lat
    scale[:2, :2] = scale[2:4, 2:4] = rng.uniform(0, 1)
    scale[HUB, :] = scale[:, HUB] = rng.uniform(0.2, 1)
    W = scale * rng.uniform(0.5, 1.5, (5, 5))
    np.fill_diagonal(W, rng.uniform(0, 0.3, 5))
    k, b = rng.uniform(1.5, 5), rng.uniform(1, 3)
    states = np.array([[(r >> i) & 1 for i in range(5)] for r in range(32)])
    p = 1 / (1 + np.exp(-(k * (states @ W) - b)))
    dead = p.copy()
    dead[:, HUB] = 0
    return lat, p, dead


def unified(s):
    return bool(set(s) & VIS and set(s) & AUD)


def distance(d1, d2):
    """Share of distinction phi that is not matched by a distinction with the same mechanism,
    same purviews; matched ones count by the difference of their phi. 0 = same, 1 = disjoint."""
    tot = sum(v[0] for v in d1.values()) + sum(v[0] for v in d2.values())
    same = sum(2 * min(v[0], d2[m][0]) for m, v in d1.items() if m in d2 and d2[m][1:] == v[1:])
    return 1 - same / tot if tot else 0.0


def sensory_share(healthy, dead):
    """Look only at distinctions whose mechanism is made of intact sensory units.
    reach: share of their phi (healthy) whose cause or effect reaches into the hub.
    kept:  share of their phi (healthy) found again, same purviews, after the hub dies."""
    d = {m: v for m, v in healthy.items() if HUB not in m}
    tot = sum(v[0] for v in d.values())
    if not tot:
        return "", ""
    reach = sum(v[0] for v in d.values() if HUB in v[1] or HUB in v[2])
    kept = sum(min(v[0], dead[m][0]) for m, v in d.items() if m in dead and dead[m][1:] == v[1:])
    return reach / tot, kept / tot


if __name__ == "__main__":
    formalism, seed, n, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    rng = np.random.default_rng([seed, 5])
    cols = ("formalism seed net lat state main_h main_d phi_h phi_d Phi_h Phi_d hub_in unified_h unified_d "
            "same_units distance reach kept n_rec_h n_rec_d n_one_h n_one_d tied").split()
    with open(out, "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(cols)
        for i in range(n):
            lat, H, D = net(rng)
            st = tuple(int(x) for x in rng.integers(0, 2, 4)) + (0,)
            row = st[0] + 2 * st[1] + 4 * st[2] + 8 * st[3]
            assert np.allclose(H[row, :4], D[row, :4])           # identical drive to the senses
            ph, pd = phi_table(H, st, formalism), phi_table(D, st, formalism)
            assert all(v < 1e-9 for s, v in pd.items() if HUB in s)   # a dead unit is in no complex
            if lat == 0:
                assert all(v < 1e-9 for s, v in pd.items() if unified(s))   # star minus hub: no unity
            if max(ph.values()) < 1e-6 or max(pd.values()) < 1e-6:
                continue
            (rh, t1), (rd, t2) = recursive(ph), recursive(pd)
            mh, md = max(ph, key=ph.get), max(pd, key=pd.get)
            sh, Ph = structure(H, st, mh, formalism)
            sd, Pd = structure(D, st, md, formalism)
            w.writerow([formalism, seed, i, round(lat, 4), "".join(map(str, st)),
                        "".join(map(str, mh)), "".join(map(str, md)), ph[mh], pd[md], Ph, Pd,
                        int(HUB in mh), int(unified(mh)), int(unified(md)), int(mh == md),
                        distance(sh, sd), *sensory_share(sh, sd), len(rh), len(rd), len(oneshot(ph)), len(oneshot(pd)),
                        int(t1 or t2)])
            fh.flush()

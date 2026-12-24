"""Control for atrophy.py: is the early change of content special to the hub, or does IIT's structure
jump under any small change? Same networks, small hub losses, and the same loss put on a silent
sensory unit of the same subject instead.
usage: fragility.py FORMALISM SEED OUT.csv"""
import csv, os, sys
from hub import np, phi_table, structure, HUB
from lesion import net, distance

formalism, seed, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
here = os.path.dirname(os.path.abspath(__file__))
healthy = {int(r["drawn"]): r for r in csv.DictReader(open(f"{here}/../results/atrophy_{formalism}_s{seed}.csv"))
           if float(r["g"]) == 1}
rng = np.random.default_rng([seed, 77])
with open(out, "w", newline="") as fh:
    w = csv.writer(fh)
    w.writerow("formalism seed drawn unit g same_units distance".split())
    for i in range(1, max(healthy) + 1):
        _, H, _ = net(rng)
        st = tuple(int(x) for x in rng.integers(0, 2, 4)) + (0,)
        if i not in healthy:
            continue
        r = healthy[i]
        assert r["state"] == "".join(map(str, st))
        m = tuple(int(c) for c in r["main"])
        base, _ = structure(H, st, m, formalism)
        silent = [u for u in m if u != HUB and st[u] == 0]
        for kind, u in [("hub", HUB)] + [("sense", s) for s in silent[:1]]:
            for g in (0.999, 0.99, 0.95, 0.9, 0):
                T = H.copy()
                T[:, u] *= g
                p = phi_table(T, st, formalism)
                k = max(p, key=p.get)
                d = distance(base, structure(T, st, k, formalism)[0]) if p[k] > 1e-6 else 1.0
                w.writerow([formalism, seed, i, kind, g, int(k == m), d])
        fh.flush()

"""Gentler content test for networks whose healthy main complex holds the hub.

The strict test in lesion.py asks for the same purviews. That could exaggerate: a sensory
distinction whose purview was {V2, hub} cannot keep it. Here the hub is forgiven: a sensory
distinction counts as kept if, with the hub struck from its healthy cause and effect purviews,
what is left (non-empty on both sides) is what it specifies after the hub is dead.
usage: gentle.py FORMALISM SEED OUT.csv   (same networks as ../results/lesion_FORMALISM_sSEED.csv)"""
import csv, os, sys
from hub import np, structure, HUB
from lesion import net

formalism, seed, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
here = os.path.dirname(os.path.abspath(__file__))
rows = {int(r["net"]): r for r in csv.DictReader(open(f"{here}/../results/lesion_{formalism}_s{seed}.csv"))}
rng = np.random.default_rng([seed, 5])
units = lambda s: tuple(int(c) for c in s)
strike = lambda p: tuple(u for u in p if u != HUB)
with open(out, "w", newline="") as fh:
    w = csv.writer(fh)
    w.writerow("formalism seed net size kept_gentle".split())
    for i in range(max(rows) + 1):
        _, H, D = net(rng)
        st = tuple(int(x) for x in rng.integers(0, 2, 4)) + (0,)
        r = rows.get(i)
        if r is None or r["hub_in"] == "0" or r["tied"] == "1":
            continue
        assert r["state"] == "".join(map(str, st))
        a, _ = structure(H, st, units(r["main_h"]), formalism)
        b, _ = structure(D, st, units(r["main_d"]), formalism)
        s = {m: v for m, v in a.items() if HUB not in m}
        tot = sum(v[0] for v in s.values())
        if not tot:
            continue
        kept = sum(min(v[0], b[m][0]) for m, v in s.items()
                   if m in b and strike(v[1]) and strike(v[2]) and (strike(v[1]), strike(v[2])) == b[m][1:])
        w.writerow([formalism, seed, i, len(r["main_h"]), kept / tot])

"""Hard case: healthy subject spans both senses AND contains the hub. Then the hub fades.
usage: atrophy.py FORMALISM SEED N_KEEP OUT.csv [SECONDS]

Networks are drawn exactly as in lesion.py and kept only if the healthy main complex holds the hub
and units of both senses. g multiplies P(hub on): 1 healthy ... 0 dead. The hub is silent throughout.
`drawn` counts networks tried so far, so the rarity of the case is on record."""
import csv, sys, time
from hub import np, phi_table, structure, recursive, oneshot, HUB
from lesion import net, unified, distance, sensory_share

GRID = (1, 0.9, 0.75, 0.6, 0.45, 0.3, 0.15, 0.05, 0)

if __name__ == "__main__":
    formalism, seed, keep, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    stop = time.time() + float(sys.argv[5]) if len(sys.argv) > 5 else float("inf")
    rng = np.random.default_rng([seed, 77])
    got = drawn = 0
    with open(out, "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow("formalism seed net drawn lat state g main phi Phi hub_in unified distance reach kept "
                   "n_rec n_one tied".split())
        while got < keep and time.time() < stop:
            drawn += 1
            lat, H, _ = net(rng)
            st = tuple(int(x) for x in rng.integers(0, 2, 4)) + (0,)
            ph = phi_table(H, st, formalism)
            m = max(ph, key=ph.get)
            if ph[m] < 1e-6 or HUB not in m or not unified(m) or recursive(ph)[1]:
                continue
            got += 1
            base, _ = structure(H, st, m, formalism)
            for g in GRID:
                T = H.copy()
                T[:, HUB] *= g
                p = phi_table(T, st, formalism)
                k = max(p, key=p.get)
                if p[k] < 1e-6:
                    continue
                s, P = structure(T, st, k, formalism)
                r, tied = recursive(p)
                w.writerow([formalism, seed, got, drawn, round(lat, 4), "".join(map(str, st)), g,
                            "".join(map(str, k)), p[k], P, int(HUB in k), int(unified(k)),
                            distance(base, s), *sensory_share(base, s), len(r), len(oneshot(p)), int(tied)])
            fh.flush()

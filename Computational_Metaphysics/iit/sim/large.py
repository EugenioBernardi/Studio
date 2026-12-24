"""Larger networks: does the main result survive in subjects that are not nearly trivial?
usage: large.py FAMILY SEED SECONDS OUT.csv      FAMILY is e.g. 2+2+1, 2+2+2, 3+3+1 (sense V, sense A, hub units)

Written down before the runs (a pilot on another seed was used only for timing and subject size):
  * second network family: the inputs of every unit are scaled to sum to one, so that networks of
    different size are comparable; slope 4-16, threshold 0.3-0.7
  * primary question: in subjects of FOUR OR MORE units, how much of the content specified by the
    intact sensory units is found again after hub death, hub inside against hub outside?
  * primary measure: kept_soft. Same mechanism; overlap of the purviews (Jaccard, hub struck out
    first) times the smaller phi_d. More lenient than `kept`, which wants identical purviews.
  * every network drawn is written out; nothing is selected here
All hub units are silent in every condition, so activity and drive to the senses are identical.
`half`: only the first hub unit dies (families with two hub units)."""
import csv, sys, time
from hub import np, phi_table, structure, recursive


def net(rng, v, a, h):
    n, lab = v + a + h, np.array([0] * v + [1] * a + [2] * h)
    lat = 0.0 if rng.random() < 0.25 else rng.uniform(0, 1)
    loc, hub, sd = rng.uniform(.3, 1), rng.uniform(.3, 1), rng.uniform(.1, .6)
    same, ishub = lab[:, None] == lab[None], (lab[:, None] == 2) | (lab[None] == 2)
    W = np.where(ishub, hub, np.where(same, loc, lat)) * rng.uniform(1 - sd, 1 + sd, (n, n))
    np.fill_diagonal(W, rng.uniform(0, .3, n))
    W /= W.sum(0)
    k, b = rng.uniform(4, 16), rng.uniform(.3, .7)
    st = np.array([[(r >> i) & 1 for i in range(n)] for r in range(2**n)])
    return lat, 1 / (1 + np.exp(-k * (st @ W - b)))


def jac(a, b):
    return len(a & b) / len(a | b) if a | b else 0.0


def content(healthy, lesioned, hubs):
    """distance (strict), distance (soft), and for intact sensory mechanisms: reach, kept, kept_soft"""
    def total(d): return sum(x[0] for x in d.values())
    strict = sum(min(x[0], lesioned[m][0]) for m, x in healthy.items()
                 if m in lesioned and lesioned[m][1:] == x[1:])
    soft = sum(min(x[0], lesioned[m][0]) * (jac(set(x[1]), set(lesioned[m][1])) + jac(set(x[2]), set(lesioned[m][2]))) / 2
               for m, x in healthy.items() if m in lesioned)
    tot = total(healthy) + total(lesioned)
    s = {m: x for m, x in healthy.items() if not hubs & set(m)}
    t = total(s)
    if not t:
        return 1 - 2 * strict / tot, 1 - 2 * soft / tot, "", "", ""
    reach = sum(x[0] for x in s.values() if hubs & set(x[1] + x[2])) / t
    kept = sum(min(x[0], lesioned[m][0]) for m, x in s.items() if m in lesioned and lesioned[m][1:] == x[1:]) / t
    ks = sum(min(x[0], lesioned[m][0]) * (jac(set(x[1]) - hubs, set(lesioned[m][1]) - hubs)
                                         + jac(set(x[2]) - hubs, set(lesioned[m][2]) - hubs)) / 2
             for m, x in s.items() if m in lesioned) / t
    return 1 - 2 * strict / tot, 1 - 2 * soft / tot, reach, kept, ks


if __name__ == "__main__":
    fam, seed, secs, out = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
    v, a, h = map(int, fam.split("+"))
    n, V, A, H = v + a + h, set(range(v)), set(range(v, v + a)), set(range(v + a, v + a + h))
    rng, t0 = np.random.default_rng([seed, v, a, h, 77]), time.time()
    cols = "family seed net lat cond main_h main_l size_h size_l hub_in uni_h uni_l Phi_h Phi_l dist dist_soft reach kept kept_soft nsub_h nsub_l tied".split()
    with open(out, "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(cols); i = -1
        while time.time() - t0 < secs:
            i += 1
            lat, T = net(rng, v, a, h)
            s = tuple(int(x) for x in rng.integers(0, 2, v + a)) + (0,) * h
            ph = phi_table(T, s)
            if not ph or max(ph.values()) < 1e-6:
                continue
            mh = max(ph, key=ph.get); dh, Ph = structure(T, s, mh); rh, t1 = recursive(ph)
            for cond, dead in [("dead", H)] + ([("half", {v + a})] if h > 1 else []):
                L = T.copy(); L[:, sorted(dead)] = 0
                pl = phi_table(L, s)
                assert all(p < 1e-9 for x, p in pl.items() if dead & set(x))
                if cond == "dead" and lat == 0:
                    assert all(p < 1e-9 for x, p in pl.items() if V & set(x) and A & set(x))
                if not pl or max(pl.values()) < 1e-6:
                    ml, dl, Pl, rl, t2 = (), {}, 0.0, set(), False
                else:
                    ml = max(pl, key=pl.get); dl, Pl = structure(L, s, ml); rl, t2 = recursive(pl)
                uni = lambda m: int(bool(V & set(m) and A & set(m)))
                w.writerow([fam, seed, i, round(lat, 4), cond, "".join(map(str, mh)), "".join(map(str, ml)), len(mh), len(ml),
                            int(bool(H & set(mh))), uni(mh), uni(ml), Ph, Pl, *content(dh, dl, dead), len(rh), len(rl), int(t1 or t2)])
            fh.flush()

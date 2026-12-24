"""Does hub loss undo likeness by MEANING, or does it only scramble likeness?
usage: concepts.py granted|free SEED SECONDS OUT.csv

Six units: V1 V2 (seen), A1 A2 (heard), H1 H2 (hub). H1 binds V1 and A1 (concept 1, say the duck seen and
the duck heard), H2 binds V2 and A2 (concept 2). Links within a sense, links between the senses and the
link H1-H2 carry no meaning: between the senses every pair of units has the same strength up to jitter.
Four stimuli, one sensory unit on each. Hub units are always silent. Any two stimuli differ in exactly two
sensory units, so the activity itself makes no pair more alike than another.

Written down before the runs (pilots looked at timing, subject size and phi_s of healthy networks only):
  distance   as in similarity.py: one minus matched phi_d of the two cause-effect structures
  sem        mean distance of unrelated pairs (V1-A2, V2-A1) minus same meaning (V1-A1, V2-A2)
  per        the same minus same sense (V1-V2, A1-A2). Above 0 = more alike than unrelated.
  sem_s      sem from the distinctions of sensory units alone (what the intact senses contribute)
granted: the border is drawn by us, twice in the SAME network: around all six units (hub inside), and around
  the four sensory units (hub outside). Networks are drawn at random and kept if both borders have phi_s > 0
  for all four healthy stimuli; every kept network is reported. A dead unit cannot be in a complex, so after
  hub death the inside border shrinks to the living units.
  Conditions: in (healthy, 6), h1 / h2 (one hub unit dead, 5), out (healthy, 4), dead (both dead, 4);
  re_in, re_dead: same weights, but H1 binds V1 and V2, H2 binds A1 and A2 (binds a sense, not a meaning).
  Predictions: (1) sem > 0 in `in`, near 0 in `dead` and in `out`; (2) loss of ONE hub unit costs the sem of
  its own concept more than that of the other concept; (3) in the rewired network hub death costs per, not sem.
free: the border is the main complex, as IIT wants. All networks with a healthy subject for every stimulus are
  kept. Hub in the subject for at least half of the stimuli, against never."""
import csv, sys, time
from hub import np, pyphi, phi_table
from similarity import dist
from rules import recursive

SIX, FIVE, FOUR = (0, 1, 2, 3, 4, 5), {4: (0, 1, 2, 3, 5), 5: (0, 1, 2, 3, 4)}, (0, 1, 2, 3)
STIM = [tuple(int(i == u) for i in range(6)) for u in range(4)]
F = "IIT_4_0_2023"
ST = np.array([[(r >> i) & 1 for i in range(6)] for r in range(64)])
MEANING, SENSE, UNREL = ((0, 2), (1, 3)), ((0, 1), (2, 3)), ((0, 3), (1, 2))


def draw(rng):
    """two transition tables from the same numbers: hub binds meanings, hub binds senses"""
    lo, hu, hh = rng.uniform(.3, 1, 3); la = rng.uniform(0, .6); sd = rng.uniform(.02, .3)
    J, diag = rng.uniform(1 - sd, 1 + sd, (6, 6)), rng.uniform(0, .3, 6)
    k, b = rng.uniform(1, 16), rng.uniform(.2, .6)
    out = []
    for bind in (((0, 4), (2, 4), (1, 5), (3, 5)), ((0, 4), (1, 4), (2, 5), (3, 5))):
        B = np.zeros((6, 6))
        for x, prs in ((lo, SENSE), (la, MEANING + UNREL), (hu, bind), (hh, ((4, 5),))):
            for p, q in prs:
                B[p, q] = B[q, p] = x
        W = B * J; np.fill_diagonal(W, diag); W /= W.sum(0)
        out.append(1 / (1 + np.exp(-k * (ST @ W - b))))
    return dict(lo=lo, hu=hu, hh=hh, la=la, sd=sd, k=k, b=b), *out


def kill(T, units):
    D = T.copy(); D[:, list(units)] = 0
    for s in STIM:
        r = sum(x << i for i, x in enumerate(s))
        assert np.allclose(T[r, :4], D[r, :4])
    return D


def phis(T, m):
    sub = pyphi.Substrate(T)
    return [float(sub.sia(s, subset=m, formalism=F).phi) for s in STIM]


def ces(T, s, m):
    side = lambda x: frozenset(zip(map(int, x.purview), map(int, x.specified_state.state)))
    return {tuple(map(int, d.mechanism)): (float(d.phi), side(d.cause), side(d.effect))
            for d in pyphi.Substrate(T).ces(s, subset=m, formalism=F).distinctions}


def pulls(C):
    """six distances, for whole structures and for sensory mechanisms only"""
    r = {}
    for tag, X in (("", C), ("s_", [{m: x for m, x in c.items() if max(m) < 4} for c in C])):
        for p, q in MEANING + SENSE + UNREL:
            r[f"{tag}{p}{q}"] = dist(X[p], X[q])
    return r


COLS = "mode seed net cond lo hu hh la sd k b sizes borders hub_share phi_ok tied 02 13 01 23 03 12 s_02 s_13 s_01 s_23 s_03 s_12".split()

if __name__ == "__main__":
    mode, seed, secs, out = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
    rng, t0, i = np.random.default_rng([seed, 79, mode == "free"]), time.time(), -1
    with open(out, "w", newline="") as fh:
        w = csv.DictWriter(fh, COLS); w.writeheader()
        def put(cond, par, B, C, ok, tied=0):
            w.writerow(dict(mode=mode, seed=seed, net=i, cond=cond, **{x: round(y, 4) for x, y in par.items()},
                            sizes="/".join(str(len(m)) for m in B), borders="/".join("".join(map(str, m)) for m in B),
                            hub_share=np.mean([bool({4, 5} & set(m)) for m in B]), phi_ok=ok, tied=int(tied), **pulls(C)))
        while time.time() - t0 < secs:
            i += 1
            par, T, R = draw(rng)
            D = kill(T, (4, 5))
            if mode == "granted":
                if min(phis(T, FOUR)) < 1e-9 or min(phis(T, SIX)) < 1e-9:
                    continue
                L = [("in", T, SIX), ("h1", kill(T, (4,)), FIVE[4]), ("h2", kill(T, (5,)), FIVE[5]), ("out", T, FOUR),
                     ("dead", D, FOUR), ("re_in", R, SIX), ("re_dead", kill(R, (4, 5)), FOUR)]
                for cond, X, m in L:
                    put(cond, par, [m] * 4, [ces(X, s, m) for s in STIM], sum(x > 1e-9 for x in phis(X, m)))
            else:
                rows = []
                for cond, X in (("healthy", T), ("h1", kill(T, (4,))), ("h2", kill(T, (5,))), ("dead", D)):
                    P = [phi_table(X, s) for s in STIM]
                    B = [max(p, key=p.get) if p and max(p.values()) > 1e-6 else () for p in P]
                    if cond == "healthy" and not all(B):
                        break
                    rows.append((cond, par, B, [ces(X, s, m) if m else {} for s, m in zip(STIM, B)], sum(map(bool, B)), any(recursive(p)[1] for p in P if p)))
                for r in rows:
                    put(*r)
            fh.flush()
        print("drawn", i + 1)

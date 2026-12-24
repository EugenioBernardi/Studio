"""Does hub death change which experiences are alike?
usage: similarity.py FAMILY SEED SECONDS OUT.csv      FAMILY e.g. 2+2+1

Written down before the runs:
  * the senses are put in every possible state, the hub is always silent. So for every stimulus the
    activity, the drive to the senses and the immediate response of the senses are the same with a
    healthy and with a dead hub (asserted).
  * for each stimulus we take the main complex and its distinctions. The distance between two
    experiences is one minus their matched phi_d; a match needs the same mechanism and counts by the
    overlap (Jaccard) of the (unit, state) pairs in the cause and effect purviews.
  * geom: Spearman correlation between the distances of all pairs of stimuli, healthy against dead.
    1 = the same things look alike. Undefined (blank) if a matrix is constant.
  * primary comparison: networks whose hub is in the main complex for no stimulus, against networks
    where it is in for at least half of them. Second look: only networks with a mean healthy subject
    of three or more units.
  * same networks as large.py (second family, inputs scaled to one)."""
import csv, itertools, sys, time
from scipy.stats import spearmanr
from hub import np, phi_table, pyphi, recursive
from large import net, jac


def content(T, s):
    """main complex and {mechanism: (phi_d, cause {(unit, state)}, effect {(unit, state)})}"""
    ph = phi_table(T, s)
    if not ph or max(ph.values()) < 1e-6:
        return (), {}, False
    m = max(ph, key=ph.get)
    c = pyphi.Substrate(T).ces(s, subset=m, formalism="IIT_4_0_2023")
    side = lambda x: frozenset(zip(map(int, x.purview), map(int, x.specified_state.state)))
    return m, {tuple(map(int, d.mechanism)): (float(d.phi), side(d.cause), side(d.effect)) for d in c.distinctions}, recursive(ph)[1]


def dist(a, b):
    t = sum(x[0] for x in a.values()) + sum(x[0] for x in b.values())
    if not t:
        return 0.0
    return 1 - sum(min(x[0], b[m][0]) * (jac(x[1], b[m][1]) + jac(x[2], b[m][2])) for m, x in a.items() if m in b) / t


def rho(x, y):
    return "" if np.ptp(x) < 1e-9 or np.ptp(y) < 1e-9 else spearmanr(x, y)[0]


if __name__ == "__main__":
    fam, seed, secs, out = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
    v, a, h = map(int, fam.split("+")); n = v + a + h; H = set(range(v + a, n))
    rng, t0 = np.random.default_rng([seed, v, a, h, 78]), time.time()
    stim = [s + (0,) * h for s in itertools.product((0, 1), repeat=v + a)]
    rows = [sum(b << i for i, b in enumerate(s)) for s in stim]
    pairs = list(itertools.combinations(range(len(stim)), 2))
    ham = np.array([sum(p != q for p, q in zip(stim[i], stim[j])) for i, j in pairs])
    cols = "family seed net lat hub_share size_h size_d moved same_stim mean_h mean_d geom nn_changed phys_h phys_d tied".split()
    with open(out, "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(cols); i = -1
        while time.time() - t0 < secs:
            i += 1
            lat, T = net(rng, v, a, h)
            D = T.copy(); D[:, sorted(H)] = 0
            assert np.allclose(T[rows][:, :v + a], D[rows][:, :v + a])
            A, B = [content(T, s) for s in stim], [content(D, s) for s in stim]
            dh = np.array([dist(A[p][1], A[q][1]) for p, q in pairs]); dd = np.array([dist(B[p][1], B[q][1]) for p, q in pairs])
            def nearest(d):
                M = np.full((len(stim),) * 2, np.inf)
                for (p, q), x in zip(pairs, d): M[p, q] = M[q, p] = x
                return [set(np.flatnonzero(r <= r.min() + 1e-9)) for r in M]
            nn = np.mean([not (x & y) for x, y in zip(nearest(dh), nearest(dd))])
            w.writerow([fam, seed, i, round(lat, 4), np.mean([bool(H & set(x[0])) for x in A]), np.mean([len(x[0]) for x in A]),
                        np.mean([len(x[0]) for x in B]), np.mean([x[0] != y[0] for x, y in zip(A, B)]),
                        np.mean([dist(x[1], y[1]) for x, y in zip(A, B)]), dh.mean(), dd.mean(), rho(dh, dd), nn,
                        rho(dh, ham), rho(dd, ham), int(any(x[2] for x in A + B))])
            fh.flush()

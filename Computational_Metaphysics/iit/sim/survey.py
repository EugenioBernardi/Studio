"""How often do IIT's two exclusion rules disagree on random small networks?
usage: survey.py FORMALISM SEED N_NETS N_UNITS OUT.csv"""
import csv, sys
from nets import np, sigmoid_tpm, phi_table
from rules import oneshot, recursive

formalism, seed, nets, n, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
rng = np.random.default_rng([seed, n])
with open(out, "w", newline="") as fh:
    w = csv.writer(fh)
    w.writerow("formalism seed net n k density state n_oneshot n_recursive tied differ units_only_recursive".split())
    for i in range(nets):
        k, dens = rng.uniform(0.5, 4), rng.uniform(0.3, 1)
        W = rng.exponential(1, (n, n)) * (rng.random((n, n)) < dens)
        W = W / np.maximum(W.sum(0), 1e-9)
        state = tuple(int(b) for b in rng.integers(0, 2, n))
        phi = phi_table(sigmoid_tpm(W, k), state, formalism)
        one = oneshot(phi)
        rec, tied = recursive(phi)
        assert tied or one <= rec          # theorem oneshot_sub_recursive
        extra = sorted({u for s in rec - one for u in s})
        w.writerow([formalism, seed, i, n, round(k, 3), round(dens, 3), "".join(map(str, state)),
                    len(one), len(rec), int(tied), int(one != rec), len(extra)])

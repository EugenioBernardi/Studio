"""EXPLORATORY follow-up to concepts.py, written after its results were read.
usage: concepts_on.py granted SEED - OUT.csv     (the networks kept by concepts.py with that seed)
       concepts_on.py free SEED SECONDS OUT.csv  (new networks)

Why: in concepts.py predictions 2 and 3 failed, prediction 1 failed with the granted border, and with the
main complex as border the subject mostly left out the active sensory unit. There the hub was silent although
its concept was shown. Here the living hub unit of the shown concept is ON (the duck is recognised); a dead unit
is off. The activity now differs between healthy and dead, and activity alone already makes same meaning alike
(two units differ, against four). What is asked is therefore about sem_s, the distinctions of the sensory
units, and not only sem. Measures and conditions as in concepts.py, without the rewired network.
Expected if likeness by meaning needs an active hub: (1) sem_s > 0 in `in`, about 0 in `dead`;
(2) one dead hub unit costs its own concept more than the other. Either outcome is reported.
Networks with granted border were kept for phi_s > 0 with a silent hub; phi_ok says how many stimuli
still have it here."""
import csv, glob, os, sys, time
from concepts import COLS, FIVE, FOUR, SIX, STIM, ces, draw, kill, np, phi_table, pulls, pyphi, recursive, F  # noqa


def states(dead):
    """the four stimuli with the living hub unit of the shown concept on"""
    return [tuple(1 if i == u or (i == 4 + u % 2 and i not in dead) else 0 for i in range(6)) for u in range(4)]


if __name__ == "__main__":
    mode, seed, secs, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
    here = os.path.dirname(os.path.abspath(__file__))
    want = None
    if mode == "granted":
        want = {int(r["net"]) for r in csv.DictReader(open(f"{here}/../results/concepts_granted_s{seed}.csv")) if r["cond"] == "re_dead"}
    rng, t0, i = np.random.default_rng([seed, 79, mode == "free"]), time.time(), -1
    with open(out, "w", newline="") as fh:
        w = csv.DictWriter(fh, COLS); w.writeheader()
        def put(cond, par, B, C, ok, tied=0):
            w.writerow(dict(mode=mode + "_on", seed=seed, net=i, cond=cond, **{x: round(y, 4) for x, y in par.items()},
                            sizes="/".join(str(len(m)) for m in B), borders="/".join("".join(map(str, m)) for m in B),
                            hub_share=np.mean([bool({4, 5} & set(m)) for m in B]), phi_ok=ok, tied=int(tied), **pulls(C)))
        while (want and i < max(want)) if want is not None else time.time() - t0 < float(secs):
            i += 1
            par, T, _ = draw(rng)
            if want is not None and i not in want:
                continue
            net = {"in": (T, ()), "h1": (kill(T, (4,)), (4,)), "h2": (kill(T, (5,)), (5,)), "dead": (kill(T, (4, 5)), (4, 5))}
            if mode == "granted":
                for cond, m in (("in", SIX), ("h1", FIVE[4]), ("h2", FIVE[5]), ("out", FOUR), ("dead", FOUR)):
                    X, dead = net["in" if cond == "out" else cond]
                    Z = states(dead); sub = pyphi.Substrate(X)
                    put(cond, par, [m] * 4, [ces(X, z, m) for z in Z], sum(float(sub.sia(z, subset=m, formalism=F).phi) > 1e-9 for z in Z))
            else:
                L = []
                for cond, (X, dead) in net.items():
                    Z = states(dead); P = [phi_table(X, z) for z in Z]
                    B = [max(p, key=p.get) if p and max(p.values()) > 1e-6 else () for p in P]
                    if cond == "in" and not all(B):
                        break
                    L.append(("healthy" if cond == "in" else cond, par, B, [ces(X, z, m) if m else {} for z, m in zip(Z, B)], sum(map(bool, B)), any(recursive(p)[1] for p in P if p)))
                for r in L:
                    put(*r)
            fh.flush()

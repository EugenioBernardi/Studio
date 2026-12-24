"""Exclusion rules of IIT 4.0 applied to a table {units: phi_s}."""
from itertools import combinations

TOL = 1e-10


def overlap(a, b):
    return bool(set(a) & set(b))


def oneshot(phi):
    """IIT 4.0 Eq. 26: strictly beats every overlapping candidate."""
    c = {s: p for s, p in phi.items() if p > TOL}
    return {s for s in c if all(c[t] < c[s] - TOL for t in c if t != s and overlap(s, t))}


def recursive(phi):
    """Eqs. 24-25: best first, drop overlapping. Returns (complexes, tied);
    `tied` is True if an overlap tie ever had to be dropped."""
    c = {s: p for s, p in phi.items() if p > TOL}
    out, tied = set(), False
    while c:
        top = max(c.values())
        tier = [s for s in c if c[s] >= top - TOL]
        clash = {x for a, b in combinations(tier, 2) if overlap(a, b) for x in (a, b)}
        tied |= bool(clash)
        won = [s for s in tier if s not in clash]
        out |= set(won)
        c = {s: p for s, p in c.items()
             if s not in tier and not any(overlap(s, w) for w in won)}
    return out, tied

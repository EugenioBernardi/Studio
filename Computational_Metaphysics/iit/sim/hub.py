"""Toy hub-and-spoke model of semantic dementia.

Units 0,1 = visual module; 2,3 = auditory module; 4 = semantic hub.
P(unit on next) = logistic(k * (weighted input from units that are on) - b). A silent unit sends
nothing, so a silent hub and a dead hub drive the sensory units identically.
  g    hub gain: P(hub on) is multiplied by g. g = 1 healthy, g = 0 dead (atrophy lowers g)
  lat  direct coupling between the two sensory modules
"""
from nets import np, pyphi, phi_table
from rules import oneshot, recursive

SENS, VIS, AUD, HUB = (0, 1, 2, 3), {0, 1}, {2, 3}, 4
NAMES = "V1 V2 A1 A2 H".split()


def tpm(g=1.0, lat=0.0, hub=1.0, local=1.0, self_=0.3, k=3.0, b=2.0):
    W = np.zeros((5, 5))
    for a, c in ((0, 1), (2, 3)):
        W[a, c] = W[c, a] = local
    for a in VIS:
        for c in AUD:
            W[a, c] = W[c, a] = lat
    for s in SENS:
        W[s, HUB] = W[HUB, s] = hub
    W[np.arange(5), np.arange(5)] = self_
    states = np.array([[(r >> i) & 1 for i in range(5)] for r in range(32)])
    p = 1 / (1 + np.exp(-(k * (states @ W) - b)))
    p[:, HUB] *= g
    return p


def structure(T, state, units, formalism="IIT_4_0_2023"):
    """Distinctions of the cause-effect structure of `units`: mechanism -> (phi_d, cause, effect),
    and big Phi."""
    c = pyphi.Substrate(T).ces(tuple(state), subset=tuple(units), formalism=formalism)
    d = {}
    for x in c.distinctions:
        d[tuple(int(i) for i in x.mechanism)] = (
            float(x.phi),
            tuple(int(i) for i in x.cause_purview), tuple(int(i) for i in x.effect_purview))
    return d, float(c.big_phi)

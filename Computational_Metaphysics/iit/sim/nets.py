"""Small binary networks and their system integrated information (PyPhi 2.0, IIT 4.0)."""
import os
os.environ.setdefault("PYPHI_WELCOME_OFF", "1")
os.environ.setdefault("PYPHI_AGENT_NOTE_OFF", "1")
import numpy as np
import pyphi
from pyphi.conf import presets
from pyphi.substrate import all_sias, complexes

pyphi.config.progress_bars = False
pyphi.config.parallel = False


def sigmoid_tpm(w, k, bias=0.0):
    """P(unit j on) = logistic(k * sum_i w[i,j] * (+/-1 state of i) + bias)."""
    n = len(w)
    states = np.array([[(r >> i) & 1 for i in range(n)] for r in range(2**n)])
    return 1 / (1 + np.exp(-(k * ((2 * states - 1) @ w) + bias)))


def phi_table(tpm, state, formalism="IIT_4_0_2023"):
    sub = pyphi.Substrate(np.asarray(tpm))
    sias = all_sias(sub, tuple(state), formalism=formalism, parallel=False, progress=False)
    return {tuple(int(i) for i in s.node_indices): float(s.phi) for s in sias if s.node_indices}


def pyphi_complexes(tpm, state, formalism="IIT_4_0_2023"):
    sub = pyphi.Substrate(np.asarray(tpm))
    cs = complexes(sub, tuple(state), formalism=formalism, parallel=False, progress=False)
    return {tuple(int(i) for i in c.sia.node_indices) for c in cs}

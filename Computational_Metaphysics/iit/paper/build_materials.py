"""Builds PaperOrchestra's raw materials from machine output: verbatim theorem statements, results, figure list.
Run after sim/summarise.py and sim/figures.py."""
import json, os, re, shutil
here = os.path.dirname(os.path.abspath(__file__))
T, RAW = os.path.join(here, "..", "theory"), os.path.join(here, "raw_materials")
os.makedirs(f"{RAW}/snippets", exist_ok=True)


def statement(path, name):
    """The text from `theorem name` up to its proof, copied unchanged."""
    s = open(os.path.join(T, path)).read()
    m = re.search(rf"^(theorem|corollary|lemma) {name}:.*?(?=^\s*(proof|using|by|unfolding)\b|\s+(using |unfolding |by \())", s, re.S | re.M)
    return m.group(0).rstrip()


def definition(path, name):
    s = open(os.path.join(T, path)).read()
    return re.search(rf"^definition {name} where.*?\"[^\"]*\"", s, re.S | re.M).group(0)


H, E, K, L = "hub/Hub.thy", "base/Exclusion.thy", "ties/Ties.thy", "locality/Locality.thy"
hub = [definition(H, "UNIFIED"), definition(H, "STAR")] + [statement(H, n) for n in
       ("hub_leaves", "subject_changes", "star_splits", "unity_needs_links", "unity_needs_links_oneshot", "outside_stable")]
exc = [definition(E, n) for n in ("INTEGRATED", "NO_OVERLAP", "GROUNDED", "NO_TIES", "ONESHOT", "FIX")] + \
      [statement(E, n) for n in ("FIX_unique", "oneshot_no_overlap", "oneshot_sub_recursive", "good_iff", "characterisation")] + \
      [statement(K, "tie_impossibility"), statement(L, "oneshot_local"), statement(L, "no_local_grounded_rule"), statement(L, "oneshot_ungrounded")]
N = "likeness/IIT_Likeness.thy"
lik = [statement(N, n) for n in ("blind_no_likeness", "hub_loss_ends_likeness", "likeness_left_needs_links")]
lik = [re.search(r"^locale content =.*?(?=^begin)", open(os.path.join(T, N)).read(), re.S | re.M).group(0).rstrip()] + \
      [re.search(rf"^definition {d} where.*?\n\n", open(os.path.join(T, N)).read(), re.S | re.M).group(0).rstrip() for d in ("only", "BLIND", "KILL")] + lik
for n, x in (("hub", hub), ("exclusion", exc), ("likeness", lik)):
    open(f"{RAW}/snippets/{n}.txt", "w").write("\n\n".join(x) + "\n")

captions = {"fig1_model": "The model: two visual units, two auditory units and a semantic hub. Healthy silent hub against dead hub, same activity and same drive.",
            "fig2_inside_outside": "Change of content after hub death, for networks whose healthy main complex contained the hub or did not (900 networks).",
            "fig3_large_similarity": "Left: subjects of four or more units, share of the content of intact sensory units found again after hub death. Right: agreement between the tables of distances between experiences, healthy against dead hub. Every point is one network; bars are medians.",
            "fig5_concepts": "Left: network whose two hub units each bind one thing seen and the same thing heard; grey links are blind to meaning. Middle: likeness by meaning for a border with the hub inside, after death of both hub units, and for a border with the hub outside, same networks. Right: likeness by meaning and by sense when the border is the main complex, before and after death of both hub units.",
            "fig4_atrophy": "Graded hub loss in 39 networks whose healthy subject contained the hub and spanned both senses: content changes before unity fails."}
json.dump([{"name": f"{k}.png", "caption": v} for k, v in captions.items()], open(f"{RAW}/figures/info.json", "w"), indent=1)

log = open(os.path.join(here, "..", "results", "summary.md")).read().split("\n", 1)[1] + open(os.path.join(here, "..", "results", "active.md")).read()[1:].replace("# Active", "## Active")
open(f"{RAW}/experimental_log.md", "w").write(f"""# Experimental log

## Setup
* Proof assistant: Isabelle2025 (HOL). Seven sessions in `theory/`, no `sorry`, no added axioms. Two assumptions on phi_s in `hub/Hub.thy`: DEAD (a unit that cannot change state is in no irreducible system) and SPLIT (a system in two unconnected parts is reducible). Both held in every simulated network. A model shows they are consistent.
* Calculations: PyPhi 2.0 (commit fca6b1f), formalisms IIT_4_0_2023 and IIT_4_0_2026. Five binary units: V1, V2, A1, A2, hub. P(on) = logistic(k * weighted input - b), random positive weights, about a quarter of networks without links between the senses ("star").
* Conditions: hub silent in both; healthy (can fire) or dead (cannot). Same states, same drive and same next-state probabilities for the sensory units (asserted in code).
* Second family (`large.py`, `similarity.py`): 5, 6 and 7 units (2+2+1, 2+2+2, 3+3+1: sense, sense, hub), inputs of each unit scaled to sum to one. The analysis rules stand at the top of each file and were written before the runs. Runs had time limits. Of the four runs of `large.py`, two were stopped early on the count of networks alone and a third after a first look at the results, to free the computer; the fourth ran its full time. All networks computed are reported.
* Concept networks (`concepts.py`): six units, each of two hub units binds one thing seen and the same thing heard. Rules and predictions were committed before the runs, the analysis before the results were read. `granted`: border drawn by us, with and without the hub, in the same network. `free`: border = main complex.
* The 2026 runs reuse the networks of seed 1, so results of the two formalisms must not be pooled.
* Main complex = system with the highest phi_s. "Subject" is short for it.

## Raw numeric data (generated by script)
{log}
## Proved statements, copied verbatim
```isabelle
{open(f"{RAW}/snippets/hub.txt").read()}
{open(f"{RAW}/snippets/exclusion.txt").read()}
{open(f"{RAW}/snippets/likeness.txt").read()}```

## Caveats that the paper must keep
* Toy networks. In the first family most subjects with the hub inside have two units, where the result is nearly trivial; the second family answers this with subjects of four to six units.
* Unity after hub loss survived in most of the selected five-unit networks but only in about half of the larger family. Do not write that it usually survives.
* The similarity result rests on subjects of about two units on average (at most three). The planned look at larger ones failed for lack of cases.
* The similarity result is an analogy with the colour findings in patients, not an explanation of them.
* That likeness by meaning is about zero after death of both hub units follows from the symmetry of the design (theorem `hub_loss_ends_likeness`); it is not an empirical finding. The empirical part is whether it is there before, with which border, and whether loss is specific.
* Most predictions about likeness by meaning FAILED: with the granted border a healthy hub did not make same-meaning stimuli alike, loss was not specific to the dead concept, and the rewired control failed. With the main complex as border meaning gave way to sense, but the subject left out the active sensory unit in about 90% of cases and the loss was not specific. Do not present this as the clinical pattern.
* `concepts_on.py` was planned after the results of `concepts.py` were read: exploratory.
* In `granted` the border is not the main complex. IIT does not allow a free choice of border.
* "Links outside the hub" may run through any other area where the senses meet, not only directly between two senses.
* The part "the dead hub's own distinctions vanish" is true by definition and already shown by IIT's authors.
* The early change of content under graded loss is not special to the hub: a sensory unit of the same subject gives the same picture (control above).
* Real semantic dementia also damages the anterior hippocampus, amygdala and entorhinal cortex, and later visual regions.
* Behaviour in patients is not evidence of experience by itself.
""")

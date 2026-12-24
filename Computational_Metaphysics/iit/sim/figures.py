"""Figures for the paper, drawn only from ../results/*.csv (2023 formalism: the 2026 runs reuse the
networks of seed 1, so pooling them would count networks twice). usage: figures.py OUTDIR"""
import csv, glob, os, subprocess, sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "results")
BLUE, ORANGE, INK, INK2, GRID = "#257de0", "#f47230", "#191919", "#666666", "#e6e6e6"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9, "axes.edgecolor": INK2, "axes.linewidth": .6,
                     "axes.labelcolor": INK2, "xtick.color": INK2, "ytick.color": INK2, "text.color": INK,
                     "axes.spines.top": False, "axes.spines.right": False, "axes.titlesize": 9.5,
                     "axes.titlelocation": "left", "savefig.dpi": 300})


def rows(pat):
    return [r for f in sorted(glob.glob(os.path.join(R, pat))) for r in csv.DictReader(open(f))]


def save(fig, name):
    fig.savefig(f"{out}/{name}.png", bbox_inches="tight")
    fig.savefig(f"{out}/{name}.pdf", bbox_inches="tight")
    plt.close(fig)


# 1. hub inside or outside the subject
L = [r for r in rows("lesion_IIT_4_0_2023*.csv") if r["tied"] == "0"]
fig, axs = plt.subplots(1, 2, figsize=(6.8, 2.6), sharey=True)
bins = np.linspace(0, 1, 21)
for ax, k, c, t in ((axs[0], "1", BLUE, "Hub inside the subject"), (axs[1], "0", ORANGE, "Hub outside the subject")):
    d = np.array([float(r["distance"]) for r in L if r["hub_in"] == k])
    ax.hist(d, bins, weights=np.full(len(d), 100 / len(d)), color=c, rwidth=.88)
    ax.set_title(f"{t} (n = {len(d)})")
    ax.set_xlabel("Change of content after hub death\n(0 = identical, 1 = nothing in common)")
    ax.yaxis.grid(True, color=GRID, lw=.6); ax.set_axisbelow(True)
    ax.text(.5, .8, f"median {np.median(d):.2f}", transform=ax.transAxes, ha="center")
axs[0].set_ylabel("Networks (%)")
fig.tight_layout()
save(fig, "fig2_inside_outside")

# 2. the hub fades: content against unity
A = rows("atrophy_IIT_4_0_2023*.csv")
nets = {}
for r in A:
    nets.setdefault((r["formalism"], r["seed"], r["net"]), {})[float(r["g"])] = r
N = [n for n in nets.values() if len(n) == 9 and all(r["tied"] == "0" for r in n.values())]
gs = sorted(N[0], reverse=True)
x = [100 * (1 - g) for g in gs]
D = np.array([[float(n[g]["distance"]) for g in gs] for n in N])
fig, axs = plt.subplots(1, 2, figsize=(6.8, 2.8))
q1, md, q3 = np.percentile(D, [25, 50, 75], axis=0)
axs[0].fill_between(x, q1, q3, color=BLUE, alpha=.18, lw=0)
axs[0].plot(x, md, color=BLUE, lw=2, marker="o", ms=5, mec="white", mew=1)
axs[0].set_ylabel("Change of content from healthy")
axs[0].set_title(f"Content (median, quartiles; n = {len(N)})")
axs[0].set_ylim(0, 1.03)
u = [100 * np.mean([n[g]["unified"] == "1" for n in N]) for g in gs]
h = [100 * np.mean([n[g]["hub_in"] == "1" for n in N]) for g in gs]
for y, c in ((u, ORANGE), (h, BLUE)):
    axs[1].plot(x, y, color=c, lw=2, marker="o", ms=5, mec="white", mew=1, clip_on=False)
axs[1].set_title("The subject")
axs[1].set_ylabel("Networks (%)"); axs[1].set_ylim(0, 103)
axs[1].text(98, 72, "still spans both senses", ha="right", va="top")
axs[1].text(58, 24, "still contains the hub", ha="left", va="bottom")
for ax in axs:
    ax.set_xlabel("Hub loss (%)"); ax.yaxis.grid(True, color=GRID, lw=.6); ax.set_axisbelow(True)
fig.tight_layout()
save(fig, "fig4_atrophy")

# 4. larger subjects, and similarity between experiences
def strip(ax, groups, ylab, title, half=.28):
    rng = np.random.default_rng(0)
    for x, (lab, d, c) in enumerate(groups):
        ax.scatter(x + rng.uniform(-.2, .2, len(d)), d, s=9, color=c, alpha=.45, lw=0)
        ax.plot([x - half, x + half], [np.median(d)] * 2, color=INK, lw=2, solid_capstyle="round")
        ax.text(x + half + .03, np.median(d), f"{np.median(d):.2f}".replace("-0.00", "0.00").replace("-", "\u2212"), va="center", ha="left")
    ax.set_xticks(range(len(groups)), [f"{g[0]}\n(n = {len(g[1])})" for g in groups])
    ax.set_xlim(-.5, len(groups) - .25)
    ax.set_ylabel(ylab); ax.set_title(title); ax.yaxis.grid(True, color=GRID, lw=.6); ax.set_axisbelow(True)


B = [r for r in rows("large_*.csv") if r["cond"] == "dead" and r["tied"] == "0" and int(r["size_h"]) >= 4 and r["kept_soft"]]
Q = [r for r in rows("similarity_*.csv") if r["tied"] == "0" and r["geom"]]
fig, axs = plt.subplots(1, 2, figsize=(6.8, 3))
strip(axs[0], [("Hub inside", [float(r["kept_soft"]) for r in B if r["hub_in"] == "1"], BLUE),
               ("Hub outside", [float(r["kept_soft"]) for r in B if r["hub_in"] == "0"], ORANGE)],
      "Share of sensory content\nfound again after hub death", "Subjects of four or more units")
strip(axs[1], [("Hub inside", [float(r["geom"]) for r in Q if float(r["hub_share"]) >= .5], BLUE),
               ("Hub never inside", [float(r["geom"]) for r in Q if float(r["hub_share"]) == 0], ORANGE)],
      "Agreement of similarities,\nbefore and after (rank corr.)", "Which experiences are alike")
fig.tight_layout()
save(fig, "fig3_large_similarity")

# 5. networks whose hub binds meanings
K = {}
for r in rows("concepts_granted_*.csv"):
    K.setdefault((r["seed"], r["net"]), {})[r["cond"]] = r
K = [n for n in K.values() if len(n) == 7]
if K:
    d = lambda c, *k: np.array([np.mean([float(n[c][x]) for x in k]) for n in K])
    sem = lambda c: d(c, "03", "12") - d(c, "02", "13")
    X = {}
    for r in rows("concepts_free_*.csv"):
        X.setdefault((r["seed"], r["net"]), {})[r["cond"]] = r
    X = [n for n in X.values() if float(n["healthy"]["hub_share"]) >= .5]
    f = lambda c, *k: np.array([np.mean([float(n[c][x]) for x in ("03", "12")]) - np.mean([float(n[c][x]) for x in k]) for n in X])
    fig, axs = plt.subplots(1, 3, figsize=(9.6, 3), gridspec_kw=dict(width_ratios=[.75, 1.05, 1.4]))
    ax = axs[0]
    P = {"V1": (0, 1), "V2": (0, 0), "A1": (2, 1), "A2": (2, 0), "H1": (1, 1.32), "H2": (1, -.32)}
    for a, b in (("V1", "V2"), ("A1", "A2"), ("V1", "A1"), ("V2", "A2"), ("V1", "A2"), ("V2", "A1")):
        ax.plot(*zip(P[a], P[b]), color="#bdbdbd", lw=1, ls="-" if a[0] == b[0] else (0, (3, 3)), zorder=1)
    for h, xs in (("H1", ("V1", "A1")), ("H2", ("V2", "A2"))):
        for x in xs:
            ax.plot(*zip(P[h], P[x]), color=BLUE, lw=2, zorder=1)
    for u, (x, y) in P.items():
        ax.scatter(x, y, s=430, color="white", edgecolor=BLUE if u[0] == "H" else INK2, lw=2 if u[0] == "H" else 1, zorder=2)
        ax.text(x, y, u, ha="center", va="center", zorder=3, fontsize=8.5)
    for x, y, t in ((0, 1.42, "duck\nseen"), (2, 1.42, "duck\nheard"), (0, -.42, "dog\nseen"), (2, -.42, "dog\nheard")):
        ax.text(x, y, t, ha="center", va="bottom" if y > 0 else "top", color=INK2, fontsize=8)
    ax.set_xlim(-.45, 2.45); ax.set_ylim(-1.05, 2.05); ax.axis("off"); ax.set_title("The hub binds meanings")
    GREY = "#8a8a8a"
    strip(axs[1], [("inside,\nhealthy", sem("in"), BLUE), ("dead", sem("dead"), GREY), ("outside,\nhealthy", sem("out"), ORANGE)],
          "Likeness by meaning", f"Border drawn by us (n = {len(K)})", .2)
    strip(axs[2], [("meaning,\nhealthy", f("healthy", "02", "13"), BLUE), ("meaning,\ndead", f("dead", "02", "13"), GREY),
                   ("sense,\nhealthy", f("healthy", "01", "23"), BLUE), ("sense,\ndead", f("dead", "01", "23"), GREY)],
          "Likeness", f"Border = main complex (n = {len(X)})", .2)
    for a, m in ((axs[1], 3), (axs[2], 4)):
        a.axhline(0, color=INK2, lw=.8, zorder=0); a.set_ylim(-1.05, 1.05); a.tick_params(axis="x", labelsize=8)
        a.set_xticks(range(m), [t.get_text().split("\n(n")[0] for t in a.get_xticklabels()]); a.set_xlim(-.5, m - .2)
    fig.tight_layout()
    save(fig, "fig5_concepts")

# 3. the model: same activity, same drive, different capability (Graphviz, fixed positions)
POS = {"V1": (0, 0), "V2": (0, 1.5), "H": (1.4, .75), "A1": (2.8, 0), "A2": (2.8, 1.5)}


def panel(p, dx, title, alive):
    s = f'{p}t [shape=plain, fixedsize=false, label="{title}", fontsize=11, pos="{dx + 1.4},2.35!"]; '
    for a, (x, y) in POS.items():
        look = "" if a != "H" else ('label="hub", width=.66, color="#257de0", penwidth=2.4' if alive
                                    else 'label="hub", width=.66, style="filled,dashed", fillcolor="#e6e6e6"')
        s += f'{p}{a} [{look or "label=" + a}, pos="{dx + x},{y}!"]; '
    s += f"{p}V1->{p}V2; {p}A1->{p}A2; "
    s += "".join(f'{p}{a}->{p}H [style={"solid" if alive else "dotted"}]; ' for a in ("V1", "V2", "A1", "A2"))
    return s + f"{p}V1->{p}A1 [style=dashed]; {p}V2->{p}A2 [style=dashed]; "


src = """digraph { graph [bgcolor=white, splines=true, pad=.1]
node [shape=circle, fixedsize=true, width=.5, fontname="DejaVu Sans", fontsize=10, color="#666666"]
edge [color="#666666", arrowsize=.5, dir=both]
""" + panel("a", 0, "Healthy: the hub is silent but could fire", True) + panel("b", 4.6, "Atrophied: the hub cannot fire", False) + "}"
open(f"{out}/fig1_model.dot", "w").write(src)
for f in ("png", "pdf"):
    subprocess.run(["neato", f"-T{f}", *(["-Gdpi=300"] if f == "png" else []), "-o", f"{out}/fig1_model.{f}"],
                   input=src, text=True, check=True)

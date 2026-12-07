import numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.path import Path
from matplotlib.patches import PathPatch
import make_case as m
_, s = m.badge_layers()
def draw(ax, cs, col):
    verts, codes = [], []
    for p in cs.to_polygons():
        p = np.asarray(p); verts += list(p) + [p[0]]; codes += [Path.MOVETO] + [Path.LINETO]*(len(p)-1) + [Path.CLOSEPOLY]
    if verts: ax.add_patch(PathPatch(Path(verts, codes), facecolor=col, edgecolor="none"))
fig, ax = plt.subplots(figsize=(5, 5), dpi=130)
draw(ax, s["disc"], "#f26b9c"); draw(ax, s["label"] - s["outline"] - s["bubbles"], "#ffd23f")
draw(ax, s["outline"], "#2f6fd6"); draw(ax, s["letters"], "white"); draw(ax, s["bubbles"], "white")
ax.set_xlim(-21, 21); ax.set_ylim(-21, 21); ax.set_aspect("equal"); ax.axis("off")
plt.savefig("badge_preview.png", bbox_inches="tight", facecolor="#eeeeee")

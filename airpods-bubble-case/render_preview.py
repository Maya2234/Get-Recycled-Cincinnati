import numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
import make_case as m
body = m.build()
base = m.below(body, m.SEAM - m.GAP); lid = m.above(body, m.SEAM)
def tri(man):
    mesh = man.to_mesh(); v = np.asarray(mesh.vert_properties)[:, :3]; return v[np.asarray(mesh.tri_verts)]
def draw(ax, parts, elev, azim, title):
    L = np.array([-0.4, -0.8, 0.6]); L /= np.linalg.norm(L)
    for man, col in parts:
        t = tri(man); n = np.cross(t[:,1]-t[:,0], t[:,2]-t[:,0]); n /= np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        s = 0.35 + 0.65*np.clip(n@L, 0, 1)
        pc = Poly3DCollection(t, facecolors=np.outer(s, col), edgecolors="none"); ax.add_collection3d(pc)
    ax.set_xlim(-40,40); ax.set_ylim(-40,40); ax.set_zlim(-40,40); ax.set_box_aspect((1,1,1))
    ax.view_init(elev, azim); ax.axis("off"); ax.set_title(title)
pink = np.array([1.0, 0.45, 0.68]); pink2 = np.array([0.95, 0.38, 0.62])
fig = plt.figure(figsize=(14, 5), dpi=110)
draw(fig.add_subplot(131, projection="3d"), [(base,pink),(lid,pink2)], 10, -90, "Front (closed)")
draw(fig.add_subplot(132, projection="3d"), [(base,pink),(lid.translate((0,0,4)),pink2)], 25, -55, "3/4 view (lid lifted)")
draw(fig.add_subplot(133, projection="3d"), [(base,pink),(lid,pink2)], 15, 120, "Back")
plt.tight_layout(); plt.savefig("preview.png")

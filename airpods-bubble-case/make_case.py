"""
Bubble-tape style AirPods Pro 2 case  -  parametric generator
--------------------------------------------------------------
Builds two printable parts (base + lid cap) plus a quick fit-test ring,
shaped like a round tape-gum dispenser: ridged wheel on the lower half,
rounded cap over the AirPods lid, raised label text, carabiner tab.

Requires:  pip install manifold3d numpy fonttools
Run:       python make_case.py         -> writes STLs next to this file

All dimensions in mm.  Frame: X = width, Y = depth (front = -Y), Z = height,
AirPods case centred on the origin.
"""
import math, os, struct
import numpy as np
from manifold3d import Manifold, CrossSection, JoinType, FillRule, OpType
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

# ----------------------------------------------------------------- params
W, H, D = 45.2, 60.6, 21.7      # AirPods Pro 2 (USB-C / Lightning) case
RC, RD  = 9.5, 7.0              # front-view corner radius, depth edge radius
CLR     = 0.20                  # clearance per side  (0.15 = tighter, 0.3 = looser)
LID_H   = 16.5                  # height of the AirPods lid (top -> seam). Measure yours!
GAP     = 0.6                   # gap between the two printed parts at the seam

WALL_F, WALL_B, WALL_BOT, WALL_SHELL = 2.0, 1.6, 2.4, 1.6   # thin back = wireless charging works

DISC_R  = 33.0                  # tape-wheel radius
DISC_ZC = -8.0                  # wheel centre height (case centre = 0)
RIDGES  = 84                    # bumps around the wheel edge
RIDGE_R = 0.9

EMB     = 0.8                   # raised detail height
RIM_W   = 2.2                   # raised outer rim on the front face
FONT    = r"C:\Windows\Fonts\ARLRDBD.TTF"   # Arial Rounded MT Bold

# ---- multi-color badge (separate print, glued into a bezel on the front)
BADGE_R, BADGE_Z = 20.5, -10.0   # badge radius, centre height on the case
BADGE_CLR, BEZEL_W, BEZEL_H = 0.2, 1.2, 1.2
BADGE_T = 1.6                   # pink base thickness; colour layers stack on top
LAYER   = 0.4                   # height of each colour step
TILT    = 4                     # playful tilt of the lettering (deg)
#        text,          max cap, baseline y, max width, x shift, outline
LINES = [("HUBBA BUBBA", 3.4,  9.3, 29.5, 0.0, 0.8),
         ("BUBBLE",      6.5, -0.2, 29, 0.0, 1.0),
         ("TAPE",        6.5, -9.6, 22, -3.5, 1.0)]
BUBBLES = [(11.6, -10.2, 3.2), (15.4, -4.6, 1.9), (7.4, -14.6, 1.5)]   # x, y, r

LED_Z   = 8.7                   # status-light hole height (case centre = 0); None to skip
LED_D   = 3.0
USB_W, USB_T = 14.0, 7.5        # bottom opening for USB-C plug + speaker
TAB     = True                  # carabiner tab on the right side
SEG     = 96

OUT = os.path.dirname(os.path.abspath(__file__))

# ----------------------------------------------------------------- derived
SEAM    = H / 2 - LID_H
Y_FRONT = -(D / 2 + CLR + WALL_F)
Y_BACK  = D / 2 + CLR + WALL_B
Z_FLAT  = -(H / 2 + CLR + WALL_BOT)
BIG     = 400


def rounded_box(w, h, d, rc, rd):
    """AirPods-like rounded box centred at origin (hull of 4 revolved pucks)."""
    prof = CrossSection.batch_hull([
        CrossSection.square((max(rc - rd, 0.01), d)).translate((0, -d / 2)),
        CrossSection.circle(rd, SEG // 2).translate((rc - rd, d / 2 - rd)),
        CrossSection.circle(rd, SEG // 2).translate((rc - rd, -(d / 2 - rd))),
    ])
    puck = prof.revolve(SEG).rotate((90, 0, 0))
    cx, cz = w / 2 - rc, h / 2 - rc
    return Manifold.batch_hull([puck.translate((sx * cx, 0, sz * cz))
                                for sx in (-1, 1) for sz in (-1, 1)])


def wheel_profile(r):
    """Disc with a self-supporting flat bottom (45 deg tangents)."""
    h = DISC_ZC - Z_FLAT                      # centre -> flat distance
    half = math.sqrt(2) * r - h
    disc = CrossSection.circle(r, SEG * 2).translate((0, DISC_ZC))
    foot = CrossSection.square((2 * half, 0.01)).translate((-half, Z_FLAT))
    cs = CrossSection.batch_hull([disc, foot]) if half > 0 else disc
    return cs ^ CrossSection.square((BIG, BIG)).translate((-BIG / 2, Z_FLAT))


def slab(cs, y0, y1):
    """Extrude an XZ cross-section between y0 and y1."""
    return cs.extrude(y1 - y0).rotate((90, 0, 0)).translate((0, y1, 0))


def front_relief(cs, h=EMB):
    # sink 0.2 mm into the face so the relief fuses with the body
    return cs.extrude(h + 0.2).rotate((90, 0, 0)).translate((0, Y_FRONT + 0.2, 0))


# ----------------------------------------------------------------- text
class FlatPen(BasePen):
    def __init__(self, gs):
        super().__init__(gs); self.contours, self.cur = [], []
    def _moveTo(self, p): self.cur = [p]
    def _lineTo(self, p): self.cur.append(p)
    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1]
        for t in np.linspace(0, 1, 9)[1:]:
            u = 1 - t
            self.cur.append((u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0],
                             u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]))
    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1]
        for t in np.linspace(0, 1, 7)[1:]:
            u = 1 - t
            self.cur.append((u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0],
                             u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]))
    def _closePath(self):
        if len(self.cur) > 2: self.contours.append(self.cur)
        self.cur = []
    _endPath = _closePath


_font = TTFont(FONT)
_gs, _cmap, _hmtx = _font.getGlyphSet(), _font.getBestCmap(), _font["hmtx"]
_cap = getattr(_font["OS/2"], "sCapHeight", 0) or 0.716 * _font["head"].unitsPerEm


def glyph(ch, cap):
    """Returns (CrossSection centred on its advance, advance width) in mm."""
    s = cap / _cap
    name = _cmap[ord(ch)]
    adv = _hmtx[name][0] * s
    pen = FlatPen(_gs); _gs[name].draw(pen)
    if not pen.contours:
        return None, adv
    cs = CrossSection([np.array(c, float) * s for c in pen.contours], FillRule.NonZero)
    return cs.translate((-adv / 2, 0)), adv


def text_line(txt, cap, z):
    parts, x = [], 0
    gl = [glyph(c, cap) for c in txt]
    total = sum(a for _, a in gl)
    for g, a in gl:
        if g: parts.append(g.translate((x + a / 2 - total / 2, z)))
        x += a
    return CrossSection.batch_boolean(parts, OpType.Add)  # OpType.Add


def text_arc_top(txt, cap, r, cx, cz):
    gl = [glyph(c, cap) for c in txt]
    total = sum(a for _, a in gl)
    s, parts = 0, []
    th0 = math.pi / 2 + (total / 2) / r
    for g, a in gl:
        th = th0 - (s + a / 2) / r
        if g:
            parts.append(g.rotate(math.degrees(th) - 90)
                          .translate((cx + r * math.cos(th), cz + r * math.sin(th))))
        s += a
    print(f"  arc text sweep = {math.degrees(total / r):.0f} deg")
    return CrossSection.batch_boolean(parts, OpType.Add)


# ----------------------------------------------------------------- body
def build():
    case = rounded_box(W + 2*CLR, H + 2*CLR, D + 2*CLR, RC + CLR, RD + CLR)
    shell = rounded_box(W + 2*(CLR+WALL_SHELL), H + 2*(CLR+WALL_SHELL),
                        D + 2*(CLR+WALL_SHELL), RC + CLR + WALL_SHELL, RD + CLR + WALL_SHELL)

    # ridged wheel
    prof = wheel_profile(DISC_R)
    bumps = [CrossSection.circle(RIDGE_R, 16).translate(
                (DISC_R * math.cos(2*math.pi*i/RIDGES), DISC_ZC + DISC_R * math.sin(2*math.pi*i/RIDGES)))
             for i in range(RIDGES)]
    prof_r = CrossSection.batch_boolean([prof] + bumps, OpType.Add)
    prof_r = prof_r ^ CrossSection.square((BIG, BIG)).translate((-BIG/2, Z_FLAT))   # nothing below the flat
    body = slab(prof_r, Y_FRONT, Y_BACK) + shell

    # front relief: outer rim + bezel ring the badge drops into
    rim = prof - prof.offset(-RIM_W, JoinType.Round)
    rin = BADGE_R + BADGE_CLR
    bezel = (CrossSection.circle(rin + BEZEL_W, SEG*2) - CrossSection.circle(rin, SEG*2)).translate((0, BADGE_Z))
    body = body + front_relief(rim) + front_relief(bezel, BEZEL_H)

    # carabiner tab (45 deg underside -> no supports, short vertical hole)
    if TAB:
        zt = DISC_ZC + 5
        poly = CrossSection([np.array([(DISC_R-6, zt), (DISC_R+10, zt), (DISC_R+10, zt-2),
                                       (DISC_R-5, zt-17), (DISC_R-6, zt-17)], float)], FillRule.NonZero)
        poly = poly.offset(-1, JoinType.Round).offset(1, JoinType.Round)
        ym = (Y_FRONT + Y_BACK) / 2
        tab = slab(poly, ym - 5, ym + 5)
        hole = Manifold.cylinder(40, 2.6, 2.6, 48).translate((DISC_R + 5, ym, zt - 30))
        body = body + tab - hole

    # cut-outs
    body = body - case
    usb = CrossSection.batch_hull([CrossSection.circle(USB_T/2, 32).translate((sx*(USB_W-USB_T)/2, 0)) for sx in (-1, 1)])
    body = body - usb.extrude(20).translate((0, 0, -H/2 - 15))
    if LED_Z is not None:
        body = body - Manifold.cylinder(12, LED_D/2, LED_D/2, 32).rotate((90, 0, 0)).translate((0, -D/2 + 3, LED_Z))
    # hinge relief: 45 deg chamfer on the back edge at the seam (both parts)
    c = 4.2
    yb = D/2 + CLR + WALL_SHELL
    body = body - Manifold.cube((BIG, c*math.sqrt(2), c*math.sqrt(2)), True).rotate((45, 0, 0)).translate((0, yb, SEAM))
    return body


# ----------------------------------------------------------------- badge
def bouncy_line(txt, cap, max_w):
    """Bubble lettering: each letter bobs and tilts a little. Auto-shrinks to max_w."""
    total = sum(glyph(c, cap)[1] for c in txt)
    cap *= min(1.0, max_w / total)
    gl = [glyph(c, cap) for c in txt]
    total = sum(a for _, a in gl)
    x, parts, k = -total / 2, [], 0
    for g, a in gl:
        if g:
            bob = 0.06 * cap * (1 if k % 2 else -1)
            parts.append(g.rotate(5 * (1 if k % 2 else -1)).translate((x + a / 2, bob)))
            k += 1
        x += a
    return CrossSection.batch_boolean(parts, OpType.Add), cap


def badge_layers():
    """Returns {colour: Manifold} for the badge, printed face-up, centred at origin."""
    letters, outline = [], []
    for txt, cap, y, mw, dx, ol in LINES:
        cs, used = bouncy_line(txt, cap, mw)
        cs = cs.translate((dx, y)).rotate(TILT)
        letters.append(cs)
        outline.append(cs.offset(ol, JoinType.Round, circular_segments=24))
        print(f"  '{txt}': cap {used:.1f} mm")
    letters = CrossSection.batch_boolean(letters, OpType.Add)
    outline = CrossSection.batch_boolean(outline, OpType.Add)

    bubbles = CrossSection.batch_boolean(
        [CrossSection.circle(r, 48).translate((x, y)) for x, y, r in BUBBLES], OpType.Add) - outline
    # bubble shine: a little pink crescent window in each big bubble
    shine = CrossSection.batch_boolean(
        [(CrossSection.circle(r * 0.45, 32) - CrossSection.circle(r * 0.45, 32).translate((r*0.18, -r*0.18)))
         .translate((x - r*0.35, y + r*0.35)) for x, y, r in BUBBLES if r > 1.8], OpType.Add)
    bubbles = bubbles - shine

    a, b, n, sr = 16.4, 13.0, 22, 2.6          # scalloped label
    ell = CrossSection([np.array([(a*math.cos(t), b*math.sin(t)) for t in np.linspace(0, 2*math.pi, 96, endpoint=False)])])
    label = CrossSection.batch_boolean([ell] + [CrossSection.circle(sr, 24).translate(
        (a*math.cos(2*math.pi*i/n), b*math.sin(2*math.pi*i/n))) for i in range(n)] + [outline.offset(1.1, JoinType.Round, circular_segments=24)], OpType.Add)

    disc = CrossSection.circle(BADGE_R, SEG * 2)
    if LED_Z is not None:
        led = CrossSection.circle(LED_D / 2, 24).translate((0, LED_Z - BADGE_Z))
        disc, label = disc - led, label - led

    # sanity checks
    for nm, cs in (("label", label), ("outline", outline), ("bubbles", bubbles)):
        spill = (cs - disc.offset(-0.6, JoinType.Round)).area()
        if spill > 0.01: print(f"  WARNING: {nm} spills past badge edge by {spill:.2f} mm2")
    print(f"  outline outside label: {(outline - label).area():.2f} mm2 (fine if small)")

    z0, L = BADGE_T, LAYER
    ext = lambda cs, za, zb: cs.extrude(zb - za).translate((0, 0, za))
    return {
        "pink":   ext(disc, 0, z0),
        "yellow": ext(label - outline - bubbles, z0, z0 + L),
        "blue":   ext(outline, z0, z0 + 2*L),
        "white":  ext(letters, z0 + 2*L, z0 + 3*L) + ext(bubbles, z0, z0 + 2*L),
    }, dict(disc=disc, label=label, outline=outline, letters=letters, bubbles=bubbles)


def below(m, z):  return m ^ Manifold.cube((BIG, BIG, BIG), True).translate((0, 0, z - BIG/2))
def above(m, z):  return m ^ Manifold.cube((BIG, BIG, BIG), True).translate((0, 0, z + BIG/2))


def to_bed(m):
    b = m.bounding_box()  # (xmin,ymin,zmin,xmax,ymax,zmax)
    return m.translate((-(b[0]+b[3])/2, -(b[1]+b[4])/2, -b[2]))


def write_stl(m, name):
    mesh = m.to_mesh()
    v = np.asarray(mesh.vert_properties)[:, :3].astype(np.float32)
    t = np.asarray(mesh.tri_verts)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    n = np.cross(b - a, c - a); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    path = os.path.join(OUT, name)
    with open(path, "wb") as f:
        f.write(b"bubble tape airpods case".ljust(80, b"\0"))
        f.write(struct.pack("<I", len(t)))
        rec = np.zeros(len(t), dtype=[("n", "<f4", 3), ("a", "<f4", 3), ("b", "<f4", 3), ("c", "<f4", 3), ("x", "<u2")])
        rec["n"], rec["a"], rec["b"], rec["c"] = n, a, b, c
        f.write(rec.tobytes())
    bb = m.bounding_box()
    print(f"  {name}: {bb[3]-bb[0]:.1f} x {bb[4]-bb[1]:.1f} x {bb[5]-bb[2]:.1f} mm, "
          f"{m.volume()/1000:.1f} cm3, genus {m.genus()}, {len(t)} tris")
    return path


if __name__ == "__main__":
    body = build()
    base = below(body, SEAM - GAP)
    lid = above(body, SEAM)
    write_stl(to_bed(base), "base_print_upright.stl")
    write_stl(to_bed(lid.rotate((180, 0, 0))), "lid_print_upside_down.stl")
    write_stl(to_bed(above(base, SEAM - GAP - 8)), "fit_test_ring.stl")
    write_stl(body, "assembled_preview.stl")
    # badge: one STL per colour, all sharing the same origin -> load together as one object
    layers, _ = badge_layers()
    for i, (col, man) in enumerate(layers.items(), 1):
        write_stl(man, f"badge_{i}_{col}.stl")

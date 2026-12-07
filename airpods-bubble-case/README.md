# Bubble-tape AirPods Pro 2 case (Bambu Lab H2S)

A round, ridged "tape wheel" case for the **AirPods Pro 2nd gen** case (45.2 × 60.6 × 21.7 mm).
It has a rounded cap on the lid, a raised multi-color label badge and a carabiner tab.

## Files
| File | What | Orientation |
|---|---|---|
| `fit_test_ring.stl` | 8 mm slice of the base, about 10 min to print. **Print this first.** | already on the bed |
| `base_print_upright.stl` | Wheel + lower sleeve | flat bottom down |
| `lid_print_upside_down.stl` | Lid cap | open side down |
| `assembled_preview.stl` | Both parts together, for viewing only | don't print |
| `badge_1_pink.stl` … `badge_4_white.stl` | Raised multi-color label, one STL per color | face-up, load together |
| `make_case.py` | Parametric source (edit values at the top, re-run) | |

## The badge (AMS multi-color)
![badge](badge_preview.png)

The 41 mm badge is printed flat, then glued into the raised ring on the front of the case.
The colors are stacked in height, so color changes only happen in its top ~1.2 mm (roughly 8–10 swaps in total):

| Part | Color | Height |
|---|---|---|
| `badge_1_pink` | pink (same as case) | 0–1.6 mm base |
| `badge_2_yellow` | yellow | label, 1.6–2.0 |
| `badge_3_blue` | blue | letter outlines, 1.6–2.4 |
| `badge_4_white` | white | letters 2.4–2.8, bubbles 1.6–2.4 |

1. In Bambu Studio, import all four `badge_*.stl` files **at once**. When asked "Load as a single object with multiple parts?", click **Yes**.
2. In the Objects list, give each part its filament (pink / yellow / blue / white).
3. Use 0.2 mm layers (they line up with the 0.4 mm color steps), no supports, and a smooth PEI or textured plate.
4. Glue it into the ring on the case with a few dots of CA (super glue) or a 40 mm circle of thin double-sided tape. A hole in the badge lines up with the status light.

Change the words in `LINES` in `make_case.py`. Lines shrink to fit automatically. The small top line is about 2.8 mm tall, which is fine on a 0.4 mm nozzle (a 0.2 mm nozzle makes it crisper).

## Bambu Studio settings (H2S, 0.4 nozzle)
- Filament: PLA or PLA Matte in pink (Bambu PLA Matte "Sakura Pink" is close). PETG flexes a little more if the fit is tight.
- Layer height: 0.16 mm for crisp text (0.2 mm works too).
- Walls: 3. Top/bottom: 4. Infill: 15% gyroid.
- **Supports: off.** The wheel bottom is flat, the tab underside is 45°, and the lid ceiling is a short bridge.
- Brim: optional on the base (narrow footprint).
- Both STLs open already in print orientation. Don't rotate them.

## Fit
1. Print `fit_test_ring.stl` and slide it down over the AirPods case from the top.
2. Too tight: set `CLR = 0.25` (or 0.3) in `make_case.py`. Too loose: set `CLR = 0.15`. Then run `python make_case.py`.
3. `LID_H` (16.5 mm) is where the lid separates from the base. If the base part covers the lid seam, measure your case and change it.
4. The lid cap holds on by friction. A small square of thin double-sided tape on top of the AirPods lid keeps it from sliding off.

## Notes
- Openings: USB-C/speaker at the bottom, a status-light hole on the front (`LED_Z`), and a hinge relief at the back.
- The back wall is 1.6 mm so Qi/MagSafe charging still works. MagSafe won't snap on magnetically through the case.
- The rear pairing button is covered. Slide the base off to reach it.
- The badge art is original: bubble lettering in Arial Rounded, a scalloped label and gum bubbles, styled like a gum-tape label but not a copy of any real logo. It's a fan item for personal use, so don't sell it, because the names are trademarks.

Regenerate: `pip install manifold3d numpy fonttools`, then `python make_case.py` (`python render_preview.py` for `preview.png`).

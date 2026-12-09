"""Retouch helpers for generated art: remove flat UI leftovers from an illustration.

remove_ribbon(): the v3 lobby illustration has the game title painted on a ribbon in the sky.
For camera moves on that illustration (round backgrounds, map) the baked title must go: every
ribbon pixel is replaced by the sky colour of its own row, taken from the unobstructed sky at the
left and right edges of the picture, and the patch is feathered into the original.
"""
import numpy as np
from PIL import Image, ImageFilter


def remove_ribbon(img: Image.Image, box: tuple[int, int, int, int], keep: tuple[int, int, int, int]) -> Image.Image:
    """box: (x0, y0, x1, y1) search window of the ribbon; keep: (x0, y0, x1, ·) zone that is never touched."""
    a = np.array(img.convert("RGB")).astype(np.int16)
    h, w, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    yy, xx = np.mgrid[0:h, 0:w]
    warm = (r > b + 70) & (r > 90)  # yellow, orange, red of the ribbon
    ink = (r < 120) & (g < 95) & (b < 95)  # its dark outline
    # samples of open sky: clearly cyan, not the whitish blend at a cloud's or tree top's edge
    sky = (b > r + 55) & (r < 186)
    window = (xx >= box[0]) & (xx <= box[2]) & (yy >= box[1]) & (yy <= box[3])
    guard = (xx >= keep[0]) & (xx < keep[2]) & (yy >= keep[1])
    mask = window & (warm | ink) & ~guard
    patch = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(11))  # also takes the soft shadow under the paint
    feather = np.array(patch.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)[..., None] / 255.0
    outside = ~window
    out = a.astype(np.float32).copy()
    # Sky colour per row from the unobstructed edges. Where the edges are covered by clouds or
    # tree tops (too few samples), the colour is interpolated from the nearest rows with enough
    # sky: the gradient is smooth, so the patch keeps the original sky's flow.
    counts = (sky & outside).sum(axis=1)
    robust = counts >= 80
    known = np.nonzero(robust)[0]
    table = np.zeros((h, 3), dtype=np.float32)
    for y in known:
        table[y] = np.median(a[y][sky[y] & outside[y]], axis=0)
    for y in range(h):
        if robust[y]:
            continue
        above = known[known < y]
        below = known[known > y]
        ya = above[-1] if len(above) else (below[0] if len(below) else None)
        yb = below[0] if len(below) else (above[-1] if len(above) else None)
        if ya is None or yb is None:
            continue
        t = 0.0 if yb == ya else (y - ya) / (yb - ya)
        table[y] = table[ya] * (1 - t) + table[yb] * t
    for y in np.nonzero(feather.reshape(h, -1).max(axis=1) > 0)[0]:
        out[y] = out[y] * (1 - feather[y]) + table[y] * feather[y]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))

"""Frame clean-up before WebP encoding: drop the faint alpha noise left by the cut-out and
extend the artwork's colour under the soft edge, so nothing dark fringes the outline."""
import numpy as np
from PIL import Image, ImageFilter


def clean_frame(img: Image.Image, floor: int = 10, iters: int = 32) -> Image.Image:
    arr = np.array(img.convert("RGBA")).astype(np.float32)
    # The generated art is not fully opaque inside the figure: alpha sits at 246..254 with a fine grain.
    # Snap it to 255. Left as is, the grain makes the interior "half-transparent" and the lossless alpha
    # plane of a WebP loop costs several times the size of its colour.
    arr[..., 3] = np.where(arr[..., 3] >= 246, 255, arr[..., 3])
    alpha = np.clip((arr[..., 3] - floor) * (255.0 / (255 - floor)), 0, 255)
    out = arr.copy()
    out[..., 3] = alpha
    rgb = out[..., :3].copy()
    known = alpha >= 250
    weight = known.astype(np.float32)
    for _ in range(iters):
        acc = np.zeros_like(rgb)
        wacc = np.zeros_like(weight)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx == 0 and dy == 0:
                    continue
                w = np.roll(np.roll(weight, dy, axis=0), dx, axis=1)
                acc += np.roll(np.roll(rgb, dy, axis=0), dx, axis=1) * w[..., None]
                wacc += w
        fill = (~known) & (wacc > 0)
        if not fill.any():
            break
        rgb[fill] = acc[fill] / wacc[fill][:, None]
        weight = np.where(fill, 1.0, weight)
    visible = alpha > 0
    rgb[~visible] = rgb[visible].mean(axis=0) if visible.any() else 0.0  # one flat colour under full transparency
    out[..., :3] = rgb
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def quantize_alpha(img: Image.Image, levels: int = 16) -> Image.Image:
    """Fewer alpha steps on the anti-aliased edge of a loop frame.

    The lossless alpha plane is the largest part of an animated WebP (a 3 px edge band of a 660 px
    figure costs more than its colour): 16 steps instead of 256 take a sixth off the file, and on a
    2-3 px band the difference (under 9/255 on a few edge pixels) is not visible.
    """
    if levels >= 256:
        return img
    step = 255.0 / (levels - 1)
    arr = np.array(img.convert("RGBA"))
    arr[..., 3] = (np.clip(np.round(arr[..., 3] / step), 0, levels - 1) * step).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def denoise(img: Image.Image, sigma: float) -> Image.Image:
    """Very light blur on colour only: takes the upscale grain out without touching the edge."""
    if sigma <= 0:
        return img
    flat = Image.new("RGB", img.size)
    flat.paste(img, mask=img.getchannel("A"))
    flat = flat.filter(ImageFilter.GaussianBlur(sigma))
    out = flat.convert("RGBA")
    out.putalpha(img.getchannel("A"))
    return out

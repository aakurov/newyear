"""Slice the three 3x2 Nano Banana icon sheets into transparent RGBA icons for the 4 phone mini-games.

Outputs:
  assets-src/ui/<name>.png          256x256 RGBA PNG (source for FigCraft mockup)
  app/public/assets/ui/<name>.webp  192x192 RGBA WebP (lightweight Retina-crisp web asset)
"""
from collections import deque
from pathlib import Path
import shutil
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEET_DIR = ROOT / "assets-src" / "ui" / "sheets"
SRC_OUT = ROOT / "assets-src" / "ui"
PUB_OUT = ROOT / "app" / "public" / "assets" / "ui"

SHEETS = [
    (
        "sheet_captcha_1.jpg",
        ["crutch", "dumpling", "mug", "monitor", "leaf", "cat"],
    ),
    (
        "sheet_captcha_2.jpg",
        ["stamp", "printer", "file", "patch", "testprod", "emptyact"],
    ),
    (
        "sheet_ui.jpg",
        ["jira_badge", "calendar_bell", "server_plug", "power_bolt", "inbox_tray", "stamp_alert"],
    ),
]


def remove_exterior_white(cell: Image.Image) -> Image.Image:
    """Flood-fill exterior near-white pixels from the border -> transparent, keeping interior whites intact."""
    rgb = np.asarray(cell.convert("RGB"), dtype=np.int16)
    h, w, _ = rgb.shape
    mn = rgb.min(axis=2)
    mx = rgb.max(axis=2)
    # Near-white background pixel: very bright and very low chroma
    is_bg = (mn >= 232) & ((mx - mn) <= 22)

    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(visited, 0, 255).astype(np.uint8)

    # Soften 1px fringe pixels touching exterior background so outlines stay clean on colored cards
    bg_dil = visited.copy()
    bg_dil[1:, :] |= visited[:-1, :]
    bg_dil[:-1, :] |= visited[1:, :]
    bg_dil[:, 1:] |= visited[:, :-1]
    bg_dil[:, :-1] |= visited[:, 1:]
    fringe = bg_dil & (~visited)
    lum = (rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114)
    # Only fade very bright fringe pixels (anti-aliased white halo), keep dark ink solid
    fade = fringe & (lum > 180)
    alpha[fade] = np.clip((245 - lum[fade]) * (255.0 / 65.0), 0, 255).astype(np.uint8)

    rgba = np.dstack([rgb.astype(np.uint8), alpha])
    return Image.fromarray(rgba, "RGBA")


def crop_and_pad(im: Image.Image, out_size: int, margin_frac: float = 0.05) -> Image.Image:
    alpha = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(alpha > 20)
    if len(ys) == 0:
        return Image.new("RGBA", (out_size, out_size), (0, 0, 0, 0))
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    trimmed = im.crop((x0, y0, x1, y1))
    tw, th = trimmed.size
    inner = int(round(out_size * (1.0 - 2 * margin_frac)))
    scale = min(inner / tw, inner / th)
    nw, nh = max(1, int(round(tw * scale))), max(1, int(round(th * scale)))
    resized = trimmed.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (out_size, out_size), (0, 0, 0, 0))
    canvas.alpha_composite(resized, ((out_size - nw) // 2, (out_size - nh) // 2))
    return canvas


def main() -> None:
    SRC_OUT.mkdir(parents=True, exist_ok=True)
    PUB_OUT.mkdir(parents=True, exist_ok=True)
    for filename, names in SHEETS:
        path = SHEET_DIR / filename
        sheet = Image.open(path).convert("RGB")
        sw, sh = sheet.size
        cw, ch = sw / 3.0, sh / 2.0
        for idx, name in enumerate(names):
            col = idx % 3
            row = idx // 3
            box = (int(round(col * cw)), int(round(row * ch)), int(round((col + 1) * cw)), int(round((row + 1) * ch)))
            cell = sheet.crop(box)
            cut = remove_exterior_white(cell)
            png_im = crop_and_pad(cut, 256)
            png_im.save(SRC_OUT / f"{name}.png", "PNG", optimize=True)
            webp_im = crop_and_pad(cut, 192)
            webp_path = PUB_OUT / f"{name}.webp"
            webp_im.save(webp_path, "WEBP", quality=88, method=4)
            kb = webp_path.stat().st_size / 1024
            print(f"  {name:16s} -> 192x192 webp ({kb:4.1f} KB)")


if __name__ == "__main__":
    main()

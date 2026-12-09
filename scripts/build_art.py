"""Art pipeline for «Охота за актами ФГИС ТП».

Turns approved v3 character sheets (concepts/characters/*.jpg) into game-ready assets:
  1. slice        sheet -> transparent full-body sprites  (assets-src/sprites -> app/public/assets/sprites)
  2. portraits    idle sprite -> small round face crop    (app/public/assets/portraits, < 25 KB)
  3. backgrounds  curated gen_raw/final art -> optimized JPEG/PNG backgrounds + phone wallpaper
  4. manifest     scan app/public/assets and write app/shared/artManifest.ts (so clients never 404)

Usage (always isolated, from the repo root):
  python -I scripts/build_art.py slice [sheet-name-part]
  python -I scripts/build_art.py portraits
  python -I scripts/build_art.py backgrounds
  python -I scripts/build_art.py manifest
  python -I scripts/build_art.py all
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from anim_clean import clean_frame  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SHEET_DIR = ROOT / "concepts" / "characters"
SPRITE_DIR = ROOT / "assets-src" / "sprites"
PUB = ROOT / "app" / "public" / "assets"
GEN_RAW = ROOT / "assets-src" / "gen_raw"

# sheet file -> (sprite prefix, pose names left-to-right, crop top/bottom fractions of the sheet height).
# The band starts just under the sheet edge so a raised prop (the folders of a victory pose) is never
# clipped; the printed title inside the band is dropped by `cut_sheet`.
SHEETS = {
    "03_character_nikita": ("nikita", ["idle", "panic", "solve", "victory"], 0.045, 0.885),
    "04_character_mulyazh": ("mulyazh", ["smug", "steal", "trap", "caught"], 0.045, 0.885),
    "05_character_lesha": ("lesha", ["idle", "panic", "solve", "victory"], 0.045, 0.885),
    "06_character_denis": ("denis", ["idle", "panic", "solve", "victory"], 0.045, 0.885),
    "07_character_dima": ("dima", ["idle", "panic", "solve", "victory"], 0.045, 0.885),
    "08_character_irina": ("irina", ["idle", "panic", "solve", "victory"], 0.045, 0.885),
    "09_character_andrey": ("andrey", ["idle", "panic", "solve", "victory"], 0.045, 0.885),
    "10_character_tatyana": ("tatyana", ["idle", "panic", "solve", "victory"], 0.045, 0.885),
    "11_character_maks": ("maks", ["idle", "panic", "solve", "victory"], 0.045, 0.885),
}
# The printed title occupies this top strip of a sheet (fraction of its height); a letter is shorter
# than this share of the height, a raised prop or a figure part is not.
TITLE_STRIP = 0.125
TITLE_LETTER_MAX_H = 0.09
# The two approved v3 sheets live in concepts/ directly.
SHEET_ALIASES = {
    "03_character_nikita": ROOT / "concepts" / "03_character_nikita_v3.jpg",
    "04_character_mulyazh": ROOT / "concepts" / "04_character_mulyazh_v3.jpg",
}
# Per-character portrait framing tweaks (fractions of the head box): (dx, dy, zoom)
PORTRAIT_TWEAK = {"nikita": (0.0, 0.02, 1.0), "mulyazh": (0.0, 0.0, 1.0)}
SPRITE_IDS = ["nikita", "mulyazh", "lesha", "denis", "dima", "irina", "andrey", "tatyana", "maks"]


def sheet_path(key: str) -> Path:
    """Only approved v3 sheets count: concepts/<key>_v3.(png|jpg). The flat vector sheets
    in concepts/characters/<key>.png are the rejected primitive style and are ignored."""
    if key in SHEET_ALIASES:
        return SHEET_ALIASES[key]
    for ext in (".png", ".jpg", ".jpeg"):
        p = SHEET_DIR / f"{key}_v3{ext}"
        if p.exists():
            return p
    return SHEET_DIR / f"{key}_v3.png"


def paper_reference(arr: np.ndarray) -> np.ndarray:
    corners = [arr[0:8, 0:8].reshape(-1, 3), arr[0:8, -8:].reshape(-1, 3), arr[-8:, 0:8].reshape(-1, 3), arr[-8:, -8:].reshape(-1, 3)]
    return np.median(np.concatenate(corners), axis=0)


def is_sheet_bg(rgb: np.ndarray, ref: np.ndarray, tol: int = 30) -> np.ndarray:
    """True on paper, the faint grey guide lines and the soft ground shadow under the feet.

    Everything drawn in the v3 style is enclosed by a thick dark outline, so only colours that
    are reachable from the border are removed later; whites inside the figure stay intact.
    """
    diff = np.abs(rgb - ref).max(axis=2)
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    near_paper = diff <= tol
    light_low_chroma = (mx >= 178) & ((mx - mn) <= 34)  # guide lines + warm grey shadow
    return near_paper | light_low_chroma


def components(mask: np.ndarray) -> tuple[np.ndarray, int]:
    """8-connected component labelling (iterative flood, no scipy needed)."""
    h, w = mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    cur = 0
    ys, xs = np.nonzero(mask)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if labels[y0, x0]:
            continue
        cur += 1
        dq = deque([(y0, x0)])
        labels[y0, x0] = cur
        while dq:
            y, x = dq.popleft()
            for ny in (y - 1, y, y + 1):
                for nx in (x - 1, x, x + 1):
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not labels[ny, nx]:
                        labels[ny, nx] = cur
                        dq.append((ny, nx))
    return labels, cur


def remove_paper(rgb: np.ndarray, ref: np.ndarray) -> np.ndarray:
    """Alpha matte: paper reachable from the border -> 0, figure (incl. enclosed whites) -> 255."""
    h, w = rgb.shape[:2]
    bgc = is_sheet_bg(rgb, ref)
    # Seal hairline JPEG gaps in outlines so the flood cannot leak into white shirts.
    solid = ~bgc
    dil = solid.copy()
    dil[1:, :] |= solid[:-1, :]
    dil[:-1, :] |= solid[1:, :]
    dil[:, 1:] |= solid[:, :-1]
    dil[:, :-1] |= solid[:, 1:]
    reach = ~dil
    alpha = np.full((h, w), 255, dtype=np.uint8)
    dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if reach[y, x] and alpha[y, x]:
                alpha[y, x] = 0
                dq.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if reach[y, x] and alpha[y, x]:
                alpha[y, x] = 0
                dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and reach[ny, nx] and alpha[ny, nx]:
                alpha[ny, nx] = 0
                dq.append((ny, nx))
    # Eat the 1px halo of paper colours left next to the outline (the seal above protected it).
    outer = alpha == 0
    grow = outer.copy()
    grow[1:, :] |= outer[:-1, :]
    grow[:-1, :] |= outer[1:, :]
    grow[:, 1:] |= outer[:, :-1]
    grow[:, :-1] |= outer[:, 1:]
    halo = grow & (alpha == 255) & bgc
    alpha[halo] = 0
    return alpha


def keep_figure(alpha: np.ndarray) -> np.ndarray:
    """Drop specks and slivers of neighbouring poses: keep blobs >= 5% of the main figure."""
    labels, n = components(alpha > 40)
    if n <= 1:
        return alpha
    sizes = np.bincount(labels.ravel(), minlength=n + 1)
    main = sizes[1:].max()
    keep = np.zeros(n + 1, dtype=bool)
    for i in range(1, n + 1):
        keep[i] = sizes[i] >= max(400, main * 0.05)
    return np.where(keep[labels], alpha, 0).astype(np.uint8)


def cut_sheet(key: str) -> list[tuple[str, Image.Image]]:
    prefix, poses, top_f, bot_f = SHEETS[key]
    im = Image.open(sheet_path(key)).convert("RGB")
    w, h = im.size
    band = np.array(im.crop((0, int(h * top_f), w, int(h * bot_f))))
    ref = paper_reference(band)
    fig = ~is_sheet_bg(band, ref)
    labels, n = components(fig)
    # Drop the letters of the printed title: short isolated blobs that end inside the title strip.
    # A prop held high (the folders of a victory pose) is much taller and survives.
    title_bottom = int(h * TITLE_STRIP) - int(h * top_f)
    for i in range(1, n + 1):
        ys, _ = np.nonzero(labels == i)
        if len(ys) >= 150 and ys.max() < title_bottom and (ys.max() - ys.min()) < h * TITLE_LETTER_MAX_H:
            fig[labels == i] = False
    labels, n = components(fig)
    col_w = w / len(poses)
    groups: list[list[int]] = [[] for _ in poses]
    for i in range(1, n + 1):
        ys, xs = np.nonzero(labels == i)
        if len(ys) < 150:
            continue
        col = min(len(poses) - 1, int((xs.mean()) // col_w))
        groups[col].append(i)

    out: list[tuple[str, Image.Image]] = []
    for col, pose in enumerate(poses):
        if not groups[col]:
            print(f"  !! no figure found for {prefix}_{pose}")
            continue
        sel = np.isin(labels, groups[col])
        ys, xs = np.nonzero(sel)
        x0, x1 = max(0, int(xs.min()) - 10), min(w, int(xs.max()) + 11)
        y0, y1 = max(0, int(ys.min()) - 10), int(ys.max()) + 11
        rgb = band[y0:y1, x0:x1].astype(int)
        alpha = remove_paper(rgb, ref.astype(int))
        alpha = keep_figure(alpha)
        rgba = np.dstack([rgb.astype(np.uint8), alpha])
        clean = Image.fromarray(rgba, "RGBA")
        bbox = clean.getbbox()
        if bbox:
            clean = clean.crop(bbox)
        clean.thumbnail((360, 460), Image.Resampling.LANCZOS)
        # LANCZOS on RGBA leaves pure black under the fully transparent pixels; replace it with the
        # artwork's own colour so scaled copies never grow a dark fringe (see anim_clean.clean_frame)
        clean = clean_frame(clean)
        out.append((f"{prefix}_{pose}", clean))
    return out


def cmd_slice(only: str | None = None) -> None:
    SPRITE_DIR.mkdir(parents=True, exist_ok=True)
    (PUB / "sprites").mkdir(parents=True, exist_ok=True)
    for key in SHEETS:
        if only and only not in key:
            continue
        src = sheet_path(key)
        if not src.exists():
            print(f"skip {key}: sheet not found ({src})")
            continue
        print(f"slice {src.name}")
        for name, clean in cut_sheet(key):
            out = SPRITE_DIR / f"{name}.png"
            clean.save(out, "PNG", optimize=True)
            (PUB / "sprites" / out.name).write_bytes(out.read_bytes())
            print(f"  {out.name:24s} {clean.size[0]}x{clean.size[1]}  {out.stat().st_size // 1024} KB")


def head_box(sprite: Image.Image) -> tuple[int, int, int, int]:
    """Square around the head: the blob touched by the top-most ink inside the top third of the figure."""
    a = np.array(sprite)
    h, w = a.shape[:2]
    band_h = int(h * 0.34)
    ink = a[:band_h, :, 3] > 80
    labels, n = components(ink)
    if n == 0:
        return (0, 0, w, w)
    top_label = int(labels[np.nonzero(labels)[0][0], np.nonzero(labels)[1][0]])
    ys, xs = np.nonzero(labels == top_label)
    # The blob may still include a raised forearm: use the widest dense rows (the skull) for the width.
    hw = xs.max() - xs.min() + 1
    cx = (xs.min() + xs.max()) / 2
    top = ys.min()
    size = int(hw * 1.42)
    left = int(cx - size / 2)
    return (left, int(top - size * 0.04), left + size, int(top - size * 0.04) + size)


def cmd_portraits() -> None:
    out_dir = PUB / "portraits"
    out_dir.mkdir(parents=True, exist_ok=True)
    for old in out_dir.glob("*.png"):
        old.unlink()  # earlier pipeline wrote PNG; portraits are WebP now
    size = 176
    for cid in SPRITE_IDS:
        sprite_path = SPRITE_DIR / (f"{cid}_idle.png" if cid != "mulyazh" else "mulyazh_smug.png")
        if not sprite_path.exists():
            print(f"skip portrait {cid}: no sprite")
            continue
        sprite = Image.open(sprite_path).convert("RGBA")
        l, t, r, b = head_box(sprite)
        dx, dy, zoom = PORTRAIT_TWEAK.get(cid, (0.0, 0.0, 1.0))
        side = (r - l) / zoom
        l = l + (r - l) * dx - (side - (r - l)) / 2
        t = t + (r - l) * dy - (side - (r - l)) / 2
        pad = 16
        canvas = Image.new("RGBA", (sprite.size[0] + pad * 2, sprite.size[1] + pad * 2), (0, 0, 0, 0))
        canvas.paste(sprite, (pad, pad))
        face = canvas.crop((int(l + pad), int(t + pad), int(l + pad + side), int(t + pad + side))).resize((size * 4, size * 4), Image.Resampling.LANCZOS)
        # Round sticker: cream disc behind the face, ink rim, transparent corners.
        s4 = size * 4
        disc = Image.new("L", (s4, s4), 0)
        ImageDraw.Draw(disc).ellipse((0, 0, s4 - 1, s4 - 1), fill=255)
        out = Image.new("RGBA", (s4, s4), (255, 251, 242, 255))
        out.alpha_composite(face)
        rim = Image.new("RGBA", (s4, s4), (0, 0, 0, 0))
        ImageDraw.Draw(rim).ellipse((14, 14, s4 - 15, s4 - 15), outline=(30, 36, 48, 255), width=34)
        out.alpha_composite(rim)
        out = out.resize((size, size), Image.Resampling.LANCZOS)
        mask = Image.new("L", (size * 4, size * 4), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
        out.putalpha(mask.resize((size, size), Image.Resampling.LANCZOS))
        out_path = out_dir / f"{cid}.webp"
        out.save(out_path, "WEBP", quality=84, method=6)
        kb = out_path.stat().st_size / 1024
        print(f"  {out_path.name:20s} {kb:5.1f} KB {'OK' if kb < 25 else 'TOO BIG'}")


def camera_move(
    src: Image.Image,
    centre: tuple[float, float],
    zoom: float,
    tint: tuple[int, int, int],
    strength: float,
    brightness: float,
    saturation: float = 1.0,
) -> Image.Image:
    """A "camera move" on an illustration: crop around a point, zoom back to full size, grade."""
    w, h = src.size
    cw, ch = w / zoom, h / zoom
    left = min(max(0.0, centre[0] * w - cw / 2), w - cw)
    top = min(max(0.0, centre[1] * h - ch / 2), h - ch)
    out = src.crop((round(left), round(top), round(left + cw), round(top + ch))).resize((w, h), Image.Resampling.LANCZOS)
    out = out.filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))
    out = Image.blend(out, Image.new("RGB", out.size, tint), strength)
    out = ImageEnhance.Brightness(out).enhance(brightness)
    return ImageEnhance.Color(out).enhance(saturation)


def cmd_backgrounds() -> None:
    bg_dir = PUB / "bg"
    bg_dir.mkdir(parents=True, exist_ok=True)
    lobby_src = GEN_RAW / "final" / "lobby_clean.png"

    # The lobby illustration carries the game title on a ribbon in the sky. Camera moves on that
    # picture (round locations, map) need the bare landscape, so the ribbon is retouched out.
    clean_src = GEN_RAW / "final" / "lobby_notitle.png"
    if lobby_src.exists():
        import sys

        sys.path.insert(0, str(ROOT / "scripts"))
        from art_retouch import remove_ribbon

        no_title = remove_ribbon(Image.open(lobby_src).convert("RGB"), (300, 0, 1112, 200), (825, 143, 950, 999))
        no_title.save(clean_src)
        print(f"  lobby_notitle.png     {no_title.size[0]}x{no_title.size[1]} (ribbon retouched out of the sky)")

    def save(im: Image.Image, dst: str) -> None:
        im.save(bg_dir / dst, "JPEG", quality=86, optimize=True, progressive=True)
        print(f"  {dst:12s} {im.size[0]}x{im.size[1]} {(bg_dir / dst).stat().st_size // 1024} KB")

    if lobby_src.exists():
        save(Image.open(lobby_src).convert("RGB"), "lobby.jpg")

    # Stand-in locations until bespoke art exists: camera moves on the v3 landscape, colour-graded
    # per round (bridge over the river / castle walls / deep forest / castle towers at night).
    # name: (centre x, centre y as fractions, zoom, tint, tint strength, brightness, saturation)
    moves = {
        "r1": ((0.672, 0.648), 1.35, (255, 225, 190), 0.14, 0.98, 1.06),
        "r2": ((0.612, 0.400), 1.50, (140, 110, 230), 0.38, 0.80, 1.00),
        "r3": ((0.905, 0.600), 1.70, (110, 160, 255), 0.42, 0.72, 1.00),
        "r4": ((0.618, 0.330), 1.70, (90, 60, 180), 0.52, 0.58, 1.00),
    }
    for key, (centre, zoom, tint, strength, bright, sat) in moves.items():
        bespoke = GEN_RAW / "final" / f"{key}.png"
        if bespoke.exists():
            save(Image.open(bespoke).convert("RGB"), f"{key}.jpg")
        elif clean_src.exists():
            save(camera_move(Image.open(clean_src).convert("RGB"), centre, zoom, tint, strength, bright, sat), f"{key}.jpg")
        else:
            print(f"skip bg {key}: no bespoke art and no lobby to derive from")

    map_src = GEN_RAW / "final" / "map.png"
    if map_src.exists():
        save(Image.open(map_src).convert("RGB"), "map.jpg")
    elif clean_src.exists():
        save(camera_move(Image.open(clean_src).convert("RGB"), (0.5, 0.5), 1.0, (255, 214, 150), 0.22, 0.86, 1.0), "map.jpg")
    bush = GEN_RAW / "final" / "bush.png"
    if bush.exists():
        im = Image.open(bush).convert("RGBA")
        im.save(bg_dir / "bush.png", "PNG", optimize=True)
        print(f"  bush.png     {im.size[0]}x{im.size[1]} {(bg_dir / 'bush.png').stat().st_size // 1024} KB")
    # Phone wallpaper: tiny, soft, < 40 KB — a blurred slice of the landscape keeps the v3 palette on phones.
    # Sized for an iPhone viewport (390x844 CSS px) and encoded gently: heavy JPEG quantisation
    # turns a blurred picture into visible blocks when the browser scales it up. It is cut from the
    # ribbon-free picture, so no cut-off title letters sit behind the phone cards.
    wallpaper = clean_src if clean_src.exists() else bg_dir / "lobby.jpg"
    if wallpaper.exists():
        im = Image.open(wallpaper).convert("RGB")
        tw, th = 390, 844
        scale = max(tw / im.size[0], th / im.size[1])
        im2 = im.resize((int(im.size[0] * scale) + 1, int(im.size[1] * scale) + 1), Image.Resampling.LANCZOS)
        left = (im2.size[0] - tw) // 2
        im2 = im2.crop((left, 0, left + tw, th)).filter(ImageFilter.GaussianBlur(6))
        im2.save(bg_dir / "phone.jpg", "JPEG", quality=82, optimize=True, progressive=True)
        print(f"  phone.jpg    {tw}x{th} {(bg_dir / 'phone.jpg').stat().st_size // 1024} KB")


def cmd_manifest() -> None:
    def poses(folder: Path, ext: str) -> dict:
        data: dict[str, list[str]] = {}
        if folder.exists():
            for f in sorted(folder.glob(f"*{ext}")):
                cid, _, pose = f.stem.partition("_")
                data.setdefault(cid, []).append(pose)
        return data

    anim = poses(PUB / "anim", ".webp")
    # An animated WebP can be taller than its static cut-out (head-room for a jump). Clients
    # scale the image by this factor so the figure keeps the size it has in the static sprite.
    # The reference is the cut-out the loop was rendered from (assets-src/sprites), falling
    # back to the public static twin for the poses that have one.
    anim_scale: dict[str, float] = {}
    for cid, pose_list in anim.items():
        for pose in pose_list:
            static = ROOT / "assets-src" / "sprites" / f"{cid}_{pose}.png"
            if not static.exists():
                static = PUB / "sprites" / f"{cid}_{pose}.png"
            webp = PUB / "anim" / f"{cid}_{pose}.webp"
            if not (static.exists() and webp.exists()):
                continue
            with Image.open(webp) as w, Image.open(static) as s:
                factor = w.size[1] / s.size[1]
            if abs(factor - 1) > 0.004:
                anim_scale[f"{cid}_{pose}"] = round(factor, 3)

    def names(folder: Path) -> list[str]:
        return sorted(f.stem for f in folder.glob("*.webp")) if folder.exists() else []

    art = {
        "portraits": names(PUB / "portraits"),
        "sprites": poses(PUB / "sprites", ".png"),
        # static WebP cut-outs (Mr. Mulyazh's poses from the FigCraft mockup)
        "stills": poses(PUB / "sprites", ".webp"),
        "anim": anim,
        "animScale": anim_scale,
        "bg": sorted(f.name for f in (PUB / "bg").glob("*") if f.is_file()) if (PUB / "bg").exists() else [],
        "bgPhone": names(PUB / "bg" / "phone"),
        "art": names(PUB / "art"),
        "phoneFigures": poses(PUB / "sprites" / "phone", ".webp"),
    }
    ts = (
        "// GENERATED by scripts/build_art.py — do not edit by hand.\n"
        "// Lists the art that really exists in app/public/assets so clients never request a missing file.\n"
        f"export const ART = {json.dumps(art, ensure_ascii=False, indent=2)} as const;\n\n"
        "export const hasAnim = (id: string, pose: string): boolean =>\n"
        "  Boolean((ART.anim as Record<string, readonly string[]>)[id]?.includes(pose));\n"
        "export const hasSprite = (id: string, pose: string): boolean =>\n"
        "  Boolean((ART.sprites as Record<string, readonly string[]>)[id]?.includes(pose));\n"
        "export const hasStill = (id: string, pose: string): boolean =>\n"
        "  Boolean((ART.stills as Record<string, readonly string[]>)[id]?.includes(pose));\n"
        "export const hasPortrait = (id: string): boolean => (ART.portraits as readonly string[]).includes(id);\n"
        "export const hasBg = (name: string): boolean => (ART.bg as readonly string[]).includes(name);\n"
        "export const hasArt = (name: string): boolean => (ART.art as readonly string[]).includes(name);\n"
        "/** Frame-height / figure-height of an animated WebP (1 when the frame matches the static cut-out). */\n"
        "export const animScale = (id: string, pose: string): number =>\n"
        "  (ART.animScale as Record<string, number>)[`${id}_${pose}`] ?? 1;\n"
    )
    (ROOT / "app" / "shared" / "artManifest.ts").write_text(ts, encoding="utf-8")
    print("manifest:", {k: (len(v) if isinstance(v, list) else sorted(v.keys()) if isinstance(v, dict) else v) for k, v in art.items()})


def main(argv: list[str]) -> int:
    cmd = argv[1] if len(argv) > 1 else "all"
    if cmd in ("slice", "all"):
        cmd_slice(argv[2] if len(argv) > 2 else None)
    if cmd in ("portraits", "all"):
        cmd_portraits()
    if cmd in ("backgrounds", "all"):
        cmd_backgrounds()
    if cmd in ("manifest", "all"):
        cmd_manifest()
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv))

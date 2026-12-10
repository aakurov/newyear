"""Art pipeline for «Охота за актами ФГИС ТП».

The characters come from the approved 684 px cut-outs in assets-src/figcraft/art-v3/
(sheet «09 Персонажи (полный комплект)» of the FigCraft mockup): transparent RGBA WebP,
every figure inside a 12 px transparent margin, no white box and no crop leftovers.

  1. characters   art-v3 poses -> feet-aligned masters (assets-src/sprites/*.png, native 660 px)
                  + static WebP twins for the TV (app/public/assets/sprites/*.webp)
  2. story        the snatch of the acts (art/scene-acts-snatch.webp), Nikita holding the acts
                  (sprites/nikita_holds.webp) and Nikita with the returned acts (sprites/nikita_finale.webp)
  3. phone        masters -> figures for the phone screens (app/public/assets/sprites/phone, < 45 KB)
  4. portraits    idle masters -> 352x352 round portraits (app/public/assets/portraits)
  5. backgrounds  first-version JPEG scenes (kept only as a fallback of the FigCraft backgrounds)
  6. manifest     scan app/public/assets and write app/shared/artManifest.ts (so clients never 404)

Usage (always isolated, from the repo root):
  python -I scripts/build_art.py characters
  python -I scripts/build_art.py phone
  python -I scripts/build_art.py portraits
  python -I scripts/build_art.py manifest
  python -I scripts/build_art.py all

Loops are rendered from the masters by scripts/build_anims.py.
"""
import io
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from anim_clean import clean_frame  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ART_V3 = ROOT / "assets-src" / "figcraft" / "art-v3"
SPRITE_DIR = ROOT / "assets-src" / "sprites"
PUB = ROOT / "app" / "public" / "assets"
GEN_RAW = ROOT / "assets-src" / "gen_raw"

EMPLOYEES = ("nikita", "lesha", "denis", "dima", "irina", "andrey", "tatyana", "maks")
POSES = ("idle", "panic", "victory")
# art-v3 file (without .webp) -> name in the game. «peek-right» is Mr. Mulyazh behind the left bush
# reading the stolen folder (he looks to the right); «peek-left» hides behind the right bush.
MULYAZH = {
    "mulyazh-smug": "mulyazh_smug",
    "mulyazh-caught": "mulyazh_caught",
    "mulyazh-press": "mulyazh_press",
    "mulyazh-docs": "mulyazh_docs",
    "mulyazh-jump": "mulyazh_jump",
    "peek-empty": "mulyazh_peek",
    "peek-right": "mulyazh_peek_folder",
    "peek-left": "mulyazh_peek_left",
}
# Poses that scripts/build_anims.py turns into a live loop; the static twin is their fallback.
LIVE_POSES = {f"{c}_{p}" for c in EMPLOYEES for p in POSES} | {"mulyazh_smug", "mulyazh_caught", "mulyazh_press", "mulyazh_docs"}
# The jump carries a tuft of grass under the back foot in the source: he springs over the path in
# the game, so only the figure itself is kept.
MAIN_COMPONENT_ONLY = {"mulyazh_jump"}

PORTRAIT_SIZE = 352
PHONE_BUDGET_KB = 45
STILL_BUDGET_KB = 150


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


def grow(mask: np.ndarray, times: int = 2) -> np.ndarray:
    """Dilate a boolean mask by `times` pixels (4-neighbourhood)."""
    out = mask.copy()
    for _ in range(times):
        d = out.copy()
        d[1:, :] |= out[:-1, :]
        d[:-1, :] |= out[1:, :]
        d[:, 1:] |= out[:, :-1]
        d[:, :-1] |= out[:, 1:]
        out = d
    return out


def cut_out(src: Path, main_only: bool = False) -> Image.Image:
    """A master: the figure cropped to its own outline (feet on the bottom edge), specks dropped."""
    im = Image.open(src).convert("RGBA")
    arr = np.array(im)
    alpha = arr[..., 3]
    labels, n = components(alpha > 40)
    if n > 1:
        sizes = np.bincount(labels.ravel(), minlength=n + 1)
        biggest = int(sizes[1:].max())
        keep_ids = [i for i in range(1, n + 1) if sizes[i] >= biggest * 0.001 and (not main_only or sizes[i] == biggest)]
        keep = grow(np.isin(labels, keep_ids), 2)
        arr[..., 3] = np.where(keep, alpha, 0)
    ys, xs = np.nonzero(arr[..., 3] > 8)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    return clean_frame(Image.fromarray(arr, "RGBA").crop(box))


def save_webp(im: Image.Image, dst: Path, quality: int, budget_kb: int | None = None, floor: int = 40) -> int:
    """Lossy WebP with a lossless alpha channel; quality steps down until the file fits the budget."""
    dst.parent.mkdir(parents=True, exist_ok=True)
    q = quality
    while True:
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        if budget_kb is None or buf.tell() <= budget_kb * 1024 or q <= floor:
            break
        q -= 4
    dst.write_bytes(buf.getvalue())
    return q


def prune(folder: Path, keep: set[str], ext: str) -> None:
    """Delete files of poses that are not built any more (older pipelines left them behind)."""
    if not folder.exists():
        return
    for f in folder.glob(f"*{ext}"):
        if f.stem not in keep:
            f.unlink()
            print(f"  removed stale {f.relative_to(ROOT)}")


def master(name: str) -> Path:
    return SPRITE_DIR / f"{name}.png"


def cmd_characters() -> None:
    SPRITE_DIR.mkdir(parents=True, exist_ok=True)
    sources = {f"{c}-{p}": f"{c}_{p}" for c in EMPLOYEES for p in POSES} | dict(MULYAZH) | {"nikita-holds": "nikita_holds", "scene-nikita-finale": "nikita_finale"}
    names = set(sources.values())
    prune(SPRITE_DIR, names, ".png")
    prune(PUB / "sprites", names, ".webp")
    # The TV ships WebP only: the PNG cut-outs of the older JPG sheets are gone from the public folder
    # (the masters stay in assets-src/sprites).
    for f in (PUB / "sprites").glob("*.png"):
        f.unlink()
        print(f"  removed stale {f.relative_to(ROOT)}")
    print("characters (masters + static twins for the TV)")
    for src_name, name in sources.items():
        src = ART_V3 / f"{src_name}.webp"
        if not src.exists():
            raise SystemExit(f"missing {src}")
        im = cut_out(src, main_only=name in MAIN_COMPONENT_ONLY)
        out = master(name)
        im.save(out, "PNG", optimize=True)
        twin = PUB / "sprites" / f"{name}.webp"
        close_up = name.startswith("nikita_") or (
            name.endswith(("_victory", "_panic")) and name.split("_", 1)[0] in EMPLOYEES
        )
        q = save_webp(im, twin, 95 if close_up else 88, STILL_BUDGET_KB)
        live = "loop" if name in LIVE_POSES else "still"
        print(f"  {name:20s} {im.size[0]:4d}x{im.size[1]:<4d} master {out.stat().st_size // 1024:4d} KB  twin q{q:<3d} {twin.stat().st_size // 1024:4d} KB  {live}")


def cmd_story() -> None:
    """«Муляж выхватывает акты»: both figures of the scene stay together (two separate outlines)."""
    im = cut_out(ART_V3 / "scene-acts-snatch.webp")
    out = PUB / "art" / "scene-acts-snatch.webp"
    q = save_webp(im, out, 95, 260)
    print(f"  art/scene-acts-snatch.webp  {im.size[0]}x{im.size[1]}  q{q}  {out.stat().st_size // 1024} KB")


def cmd_phone() -> None:
    out_dir = PUB / "sprites" / "phone"
    out_dir.mkdir(parents=True, exist_ok=True)
    names = {f"{c}_{p}" for c in EMPLOYEES for p in POSES}
    prune(out_dir, names, ".webp")
    print("phone figures (idle / panic / victory of every employee, native height)")
    for name in sorted(names):
        src = master(name)
        if not src.exists():
            raise SystemExit(f"missing {src}: run `characters` first")
        with Image.open(src) as s:
            im = s.convert("RGBA")
        out = out_dir / f"{name}.webp"
        q = save_webp(im, out, 88, PHONE_BUDGET_KB, floor=60)
        kb = out.stat().st_size / 1024
        print(f"  {out.name:24s} {im.size[0]:4d}x{im.size[1]:<4d} q{q:<3d} {kb:5.1f} KB  {'OK' if kb < PHONE_BUDGET_KB else 'TOO BIG'}")


def head_centre(alpha: np.ndarray, top: int) -> int:
    """Horizontal centre of the head: the middle of the ink in the eye band (no raised hand reaches it)."""
    mids = []
    for row in alpha[top + 30 : top + 90]:
        xs = np.nonzero(row > 60)[0]
        if len(xs):
            mids.append((int(xs.min()) + int(xs.max())) / 2)
    return int(round(sum(mids) / len(mids)))


def runs(row: np.ndarray) -> list[tuple[int, int]]:
    """Opaque stretches of one row: [(first, last), …]."""
    out: list[tuple[int, int]] = []
    start = None
    for x, v in enumerate(row):
        if v and start is None:
            start = x
        if not v and start is not None:
            out.append((start, x - 1))
            start = None
    if start is not None:
        out.append((start, len(row) - 1))
    return out


# Their idle pose waves with a hand beside the head: inside the square of a portrait the forearm
# joins the shoulder, so the hand cannot be dropped as a separate outline — it is cut row by row.
WAVING = {"andrey", "denis", "maks"}


def drop_raised_hand(crop: np.ndarray) -> None:
    """Row by row from the forehead down, keep only the outline the head continues into (neck, shoulders)."""
    alpha = crop[..., 3]
    h, w = alpha.shape
    start_y = h // 4
    init_runs = runs(alpha[start_y] > 40)
    if init_runs:
        prev_lo, prev_hi = max(init_runs, key=lambda r: min(r[1], w // 2 + 20) - max(r[0], w // 2 - 20))
    else:
        prev_lo = prev_hi = w // 2
    for y in range(start_y, h):
        found = runs(alpha[y] > 40)
        if not found:
            continue
        # the run with the most overlap with the one kept on the previous row
        lo, hi = max(found, key=lambda r: min(r[1], prev_hi) - max(r[0], prev_lo))
        # below the chin, the forearm joins the shoulder, so the run suddenly jumps left — cut it
        if y > int(h * 0.62) and prev_lo - lo > 12:
            lo = prev_lo - 4
        row = alpha[y]
        row[: max(0, lo - 2)] = 0
        row[hi + 3 :] = 0
        prev_lo, prev_hi = lo, hi


def cmd_portraits() -> None:
    out_dir = PUB / "portraits"
    out_dir.mkdir(parents=True, exist_ok=True)
    size = PORTRAIT_SIZE
    big = size * 4
    for cid in [*EMPLOYEES, "mulyazh"]:
        src = master(f"{cid}_idle" if cid != "mulyazh" else "mulyazh_smug")
        if not src.exists():
            raise SystemExit(f"missing {src}: run `characters` first")
        sprite = Image.open(src).convert("RGBA")
        arr = np.array(sprite)
        alpha = arr[..., 3]
        top = int(np.nonzero(alpha.any(axis=1))[0][0])
        cx = head_centre(alpha, top)
        # One true square for every face (padded with transparency when the sprite is narrower than `side`,
        # so slim standing figures like Irina or Tatyana are never stretched horizontally).
        side = 270 if cid == "mulyazh" else 236
        x0 = cx - side // 2
        y0 = max(0, top - 10)
        crop = np.zeros((side, side, 4), dtype=np.uint8)
        sx0, sx1 = max(0, x0), min(sprite.width, x0 + side)
        sy0, sy1 = max(0, y0), min(sprite.height, y0 + side)
        dx0, dy0 = sx0 - x0, sy0 - y0
        crop[dy0 : dy0 + (sy1 - sy0), dx0 : dx0 + (sx1 - sx0)] = arr[sy0:sy1, sx0:sx1]
        if cid in WAVING:
            drop_raised_hand(crop)
        face = Image.fromarray(crop, "RGBA").resize((big, big), Image.Resampling.LANCZOS)
        # Round sticker: cream disc behind the face, ink rim, transparent corners.
        disc = Image.new("L", (big, big), 0)
        ImageDraw.Draw(disc).ellipse((0, 0, big - 1, big - 1), fill=255)
        out = Image.new("RGBA", (big, big), (255, 251, 242, 255))
        out.alpha_composite(face)
        rim = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        inset = round(big * 0.02)
        width = round(big * 0.024)
        ImageDraw.Draw(rim).ellipse((inset, inset, big - 1 - inset, big - 1 - inset), outline=(30, 36, 48, 255), width=width)
        out.alpha_composite(rim)
        out = out.resize((size, size), Image.Resampling.LANCZOS)
        out.putalpha(disc.resize((size, size), Image.Resampling.LANCZOS))
        out_path = out_dir / f"{cid}.webp"
        q = save_webp(out, out_path, 86, 40)
        kb = out_path.stat().st_size / 1024
        print(f"  {out_path.name:16s} {size}x{size} q{q}  {kb:5.1f} KB  head at x{cx} in a {side}px square")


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

    # Stand-in locations of the first version: camera moves on that landscape, colour-graded
    # per round. They are only requested where the illustrated FigCraft scene is missing.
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
    # Phone wallpaper of the first version: a blurred slice of the landscape (390x844).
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
    # The reference is the master the loop was rendered from (assets-src/sprites), falling
    # back to the public static twin for the poses that have one.
    anim_scale: dict[str, float] = {}
    for cid, pose_list in anim.items():
        for pose in pose_list:
            static = SPRITE_DIR / f"{cid}_{pose}.png"
            if not static.exists():
                static = PUB / "sprites" / f"{cid}_{pose}.webp"
            webp = PUB / "anim" / f"{cid}_{pose}.webp"
            if not (static.exists() and webp.exists()):
                continue
            with Image.open(webp) as w, Image.open(static) as s:
                factor = w.size[1] / s.size[1]
            if abs(factor - 1) > 0.004:
                anim_scale[f"{cid}_{pose}"] = round(factor, 3)

    # The sheet draws every pose of a character at one scale, so a crouched pose is simply
    # shorter than the `idle` cut-out. The TV stretches a cut-out to the height of its place
    # on the stage; shown this much smaller, the pose keeps the head it has in `idle`.
    pose_scale: dict[str, float] = {}
    for cid in EMPLOYEES:
        idle = SPRITE_DIR / f"{cid}_idle.png"
        if not idle.exists():
            continue
        with Image.open(idle) as im:
            ref = im.size[1]
        for pose in ("panic", "victory"):
            other = SPRITE_DIR / f"{cid}_{pose}.png"
            if not other.exists():
                continue
            with Image.open(other) as im:
                factor = im.size[1] / ref
            if abs(factor - 1) > 0.01:
                pose_scale[f"{cid}_{pose}"] = round(factor, 3)

    def names(folder: Path) -> list[str]:
        return sorted(f.stem for f in folder.glob("*.webp")) if folder.exists() else []

    art = {
        "portraits": names(PUB / "portraits"),
        "sprites": poses(PUB / "sprites", ".png"),
        # static WebP cut-outs: every pose of every character (fallback of its loop) and the still-only poses
        "stills": poses(PUB / "sprites", ".webp"),
        "anim": anim,
        "animScale": anim_scale,
        "poseScale": pose_scale,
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
        "/** Height of a pose's cut-out relative to the character's `idle` one (a crouched pose is < 1). */\n"
        "export const poseScale = (id: string, pose: string): number =>\n"
        "  (ART.poseScale as Record<string, number>)[`${id}_${pose}`] ?? 1;\n"
    )
    (ROOT / "app" / "shared" / "artManifest.ts").write_text(ts, encoding="utf-8")
    print("manifest:", {k: len(v) for k, v in art.items()})


def main(argv: list[str]) -> int:
    cmd = argv[1] if len(argv) > 1 else "all"
    if cmd in ("characters", "all"):
        cmd_characters()
    if cmd in ("story", "all"):
        cmd_story()
    if cmd in ("phone", "all"):
        cmd_phone()
    if cmd in ("portraits", "all"):
        cmd_portraits()
    if cmd in ("backgrounds",):
        cmd_backgrounds()
    if cmd in ("manifest", "all"):
        cmd_manifest()
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv))

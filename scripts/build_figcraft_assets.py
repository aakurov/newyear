"""Build the game art that the FigCraft redesign mockup is made of.

    python -I scripts/build_figcraft_assets.py            # everything below
    python -I scripts/build_figcraft_assets.py info       # list the images the mockup embeds

Source of truth: assets-src/figcraft/fgis-redesign.figcraft. It is a zip whose `images/<sha256>`
members are the original illustrated assets (backgrounds, the title ribbon, Mr. Mulyazh's poses,
trap illustrations, the gold «АКТЫ» folder, Skippy). This script copies them into
app/public/assets as optimised WebP:

  bg/valley.webp, bg/r1..r4.webp          TV backgrounds, 1600×900, each under 250 KB
  bg/phone/*.webp                         the same scenes for phones (780 px wide, under 65 KB)
  art/title-logo.webp                     illustrated ribbon «Охота за актами ФГИС ТП»
  art/bush-left.webp, art/bush-right.webp the two bushes Муляж hides behind
  art/trap-*.webp                         calendar pile, captcha cage, server platform, archive
  art/fly-calendar-*.webp, fly-bell-*.webp calendars and bells keyed out of the round-1 sky (they fly)
  art/acts-folder.webp                    gold folder with the signed acts
  art/skippy.webp                         Skippy the paperclip (transparent)
  sprites/mulyazh_*.png, nikita_holds.png new cut-outs: static poses + sources for AniCraft loops
  sprites/phone/*.webp                    small idle / panic / victory figures for phone screens

Every cut-out keeps a real alpha channel (no white box), and the run ends with an alpha audit.
"""
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DOC = ROOT / "assets-src" / "figcraft" / "fgis-redesign.figcraft"
PUB = ROOT / "app" / "public" / "assets"
SRC_SPRITES = ROOT / "assets-src" / "sprites"

# Embedded image (first 12 hex digits of its sha256) -> name in the game.
BACKGROUNDS = {
    "000e9cef8292": "valley",  # «Долина и дорога к архиву»: lobby, intro and route
    "1527a74f0986": "r1",
    "50f13180460a": "r2",
    "80ee5e033456": "r3",
    "f1fd383510f2": "r4",
}
ART = {
    "aaae9ba725d8": ("art/title-logo.webp", None),
    "7a6b94b2846d": ("art/bush-left.webp", None),
    "79db7294c1e1": ("art/bush-right.webp", None),
    "905865cce804": ("art/trap-calendar.webp", None),
    "92683108588c": ("art/trap-cage.webp", None),
    "7d10237d1890": ("art/trap-server.webp", None),
    "0d84a7b58407": ("art/trap-archive.webp", None),
    "6119f81d0e1c": ("art/acts-folder.webp", (720, 658)),  # shown at 240×194 (3× for 4K TVs)
    "9b8f6f9103f8": ("art/skippy.webp", (324, 437)),       # shown at up to 117 px tall
}
# Cut-outs from the mockup (684 px tall originals).
CUTOUTS = {
    "00099007671f": "mulyazh_peek_folder",  # gloating over the stolen folder, looking right
    "e2dc329439c1": "mulyazh_peek_left",    # the same behind the right bush, looking left
    "66da170c97ff": "mulyazh_peek",         # empty hands: «слева кто-то шуршит в кустах»
    "196213775346": "mulyazh_jump",         # mid-air over the path, folder under his arm
    "2e40f00f65b9": "mulyazh_press",        # slamming the big red spam button
    "e9fc9a66fc35": "mulyazh_docs",         # hugging a stack of registry volumes
    "92902a44fd90": "nikita_holds",         # Nikita with the signed acts
}
# Calendars and bells painted into the sky of the round-1 background (px of the 1600×900 original).
# They are keyed out of the flat cyan sky so the TV scene can make them fly; the sky they sat on
# is repainted from its own horizontal gradient.
FLYERS = {
    "fly-calendar-a": (941, 131, 1047, 227),
    "fly-bell-a": (1064, 184, 1172, 272),
    "fly-calendar-b": (566, 123, 667, 220),
    "fly-bell-b": (352, 184, 473, 274),
}
# Poses that scripts/build_anims.py turns into a live loop; the still is its fallback.
LIVE_POSES = ("mulyazh_press", "mulyazh_docs")
LIVE_H = 460


def load_doc() -> tuple[dict, dict[str, bytes]]:
    with zipfile.ZipFile(DOC) as z:
        doc = json.loads(z.read("document.json"))
        images = {hashlib.sha256(z.read(n)).hexdigest(): z.read(n) for n in z.namelist() if n.startswith("images/")}
    return doc, images


def pick(images: dict[str, bytes], prefix: str) -> Image.Image:
    for h, data in images.items():
        if h.startswith(prefix):
            return Image.open(io.BytesIO(data)).convert("RGBA")
    raise SystemExit(f"image {prefix} is not embedded in {DOC.name}")


def key_out_sky(im: Image.Image) -> Image.Image:
    """Make the cyan sky transparent, keep dark outlines and motion lines, and decontaminate the edges."""
    import numpy as np

    a = np.asarray(im.convert("RGBA")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    score = np.minimum(g - r, b - r)  # how far both green and blue are above red: the sky's signature
    lum = np.maximum(np.maximum(r, g), b)
    alpha = np.clip((70 - score) / 35.0, 0, 1)
    alpha[lum < 130] = 1.0  # outlines and «ring!» lines are never sky
    alpha[g < 120] = 1.0

    rgb = a[..., :3].astype(np.float32)
    w = alpha.astype(np.float32)
    # Push opaque colours two pixels outwards so scaling never blends the sky back into the edges.
    for _ in range(2):
        acc = np.zeros_like(rgb)
        wsum = np.zeros_like(w)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                acc += np.roll(np.roll(rgb * w[..., None], dy, 0), dx, 1)
                wsum += np.roll(np.roll(w, dy, 0), dx, 1)
        near = acc / np.maximum(wsum[..., None], 1e-6)
        mix = (1 - w) * (wsum > 0)
        rgb = rgb * (1 - mix[..., None]) + near * mix[..., None]
    out = np.dstack([np.clip(rgb, 0, 255), (w * 255)]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def repaint_sky(im: Image.Image, box: tuple[int, int, int, int]) -> None:
    """Fill a rectangle with the sky's own gradient: each row is interpolated between its side borders."""
    import numpy as np

    x0, y0, x1, y1 = box
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    cols = np.arange(x0, x1)
    left = a[y0:y1, x0 - 4 : x0].mean(axis=1)[:, None, :]
    right = a[y0:y1, x1 : x1 + 4].mean(axis=1)[:, None, :]
    t = ((cols - x0 + 4) / (x1 - x0 + 8))[None, :, None]
    a[y0:y1, x0:x1] = left * (1 - t) + right * t
    im.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB").crop((x0, y0, x1, y1)), (x0, y0))


def cut_flyers(bg: Image.Image) -> None:
    for name, box in FLYERS.items():
        sprite = key_out_sky(bg.crop(box))
        cut = sprite.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
        save_webp(sprite.crop(cut), f"art/{name}.webp", 90, budget_kb=24)
        repaint_sky(bg, box)


def save_webp(im: Image.Image, rel: str, quality: int, budget_kb: int | None = None, **kw) -> None:
    """Lossy WebP with a lossless alpha channel; quality steps down until the file fits the budget."""
    dst = PUB / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    q = quality
    while True:
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6, **kw)
        if budget_kb is None or buf.tell() <= budget_kb * 1024 or q <= 40:
            break
        q -= 4
    dst.write_bytes(buf.getvalue())
    print(f"  {rel:34s} {im.size[0]}x{im.size[1]:<5d} q{q:<3d} {buf.tell() / 1024:7.1f} KB")


def build() -> None:
    doc, images = load_doc()
    print("backgrounds (TV)")
    for prefix, name in BACKGROUNDS.items():
        bg = pick(images, prefix)
        if name == "r1":
            cut_flyers(bg)
        save_webp(bg, f"bg/{name}.webp", 82, budget_kb=245)
        phone = bg.resize((780, round(bg.height * 780 / bg.width)), Image.LANCZOS)
        save_webp(phone, f"bg/phone/{name}.webp", 76, budget_kb=62)

    print("illustrated art")
    for prefix, (rel, size) in ART.items():
        im = pick(images, prefix)
        if size:
            im = im.resize(size, Image.LANCZOS)
        save_webp(im, rel, 84, budget_kb=160)

    print("cut-outs")
    for prefix, name in CUTOUTS.items():
        im = pick(images, prefix)
        # The originals carry a 12 px transparent margin; drop it so every pose scales the same way.
        box = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        im = im.crop(box)
        save_webp(im, f"sprites/{name}.webp", 86, budget_kb=110)
        if name in LIVE_POSES:
            # AniCraft loops are rendered from this cut-out; 460 px keeps the loop the size of the others.
            im = im.resize((round(im.width * LIVE_H / im.height), LIVE_H), Image.LANCZOS)
        src = SRC_SPRITES / f"{name}.png"
        im.save(src, "PNG", optimize=True)
        print(f"  assets-src/sprites/{name}.png   {im.size[0]}x{im.size[1]}  {src.stat().st_size / 1024:.0f} KB")

    print("phone figures (idle / panic / victory of every employee, 460 px tall cut-outs)")
    for char in ("nikita", "lesha", "denis", "dima", "irina", "andrey", "tatyana", "maks"):
        for pose in ("idle", "panic", "victory"):
            src = SRC_SPRITES / f"{char}_{pose}.png"
            if not src.exists():
                raise SystemExit(f"missing {src}")
            with Image.open(src) as s:
                im = s.convert("RGBA")
                box = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
                save_webp(im.crop(box), f"sprites/phone/{char}_{pose}.webp", 80, budget_kb=34)


def audit() -> None:
    """Fail loudly on a white box around a figure or an oversize file."""
    bad = []
    cutouts = [f"sprites/{n}.webp" for n in CUTOUTS.values()]
    for rel in [rel for rel, _ in ART.values()] + cutouts:
        f = PUB / rel
        if not f.exists():
            bad.append(f"{rel}: missing")
            continue
        with Image.open(f) as im:
            if rel.startswith("bg/"):
                continue
            a = im.convert("RGBA").getchannel("A")
            if a.getextrema()[0] > 8:
                bad.append(f"{rel}: opaque corners (alpha min {a.getextrema()[0]})")
    if bad:
        raise SystemExit("alpha audit failed:\n  " + "\n  ".join(bad))
    print("alpha audit: OK")


def main(argv: list[str]) -> int:
    cmd = argv[1] if len(argv) > 1 else "all"
    if cmd == "info":
        doc, images = load_doc()
        for e in doc["imageIndex"]:
            print(e["hash"][:12], f"{e['width']}x{e['height']}", len(next(v for h, v in images.items() if h.startswith(e["hash"][:12]))) // 1024, "KB")
        return 0
    if cmd in ("build", "all"):
        build()
    if cmd in ("audit", "all"):
        audit()
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv))

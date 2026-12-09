"""AniCraft sprite loops (seamless, feet-anchored) and the vortex, exported as animated WebP.

Every character loop is built as a real AniCraft document: the cut-out is wrapped in a graphic
symbol whose transformation point sits on the feet line, so squash, stretch and sway never make
the figure slide or float. Each pose below is periodic over the loop (or ends on a still hold),
and the duplicate closing frame is not exported, so playback loops without a jump.

The cut-outs are the masters of scripts/build_art.py (assets-src/sprites, native 660 px art of
assets-src/figcraft/art-v3): idle / panic / victory of the eight employees and smug / caught /
press / docs of Mr. Mulyazh. The motion recipes were tuned on 460 px cut-outs, so every padding
and translation is scaled with the height of the sprite it is applied to.

  python -I scripts/build_anims.py                   # everything
  python -I scripts/build_anims.py nikita_idle ...   # selected loops

Frames are rendered by AniCraft with real transparency and encoded with Pillow (lossy colour,
lossless alpha) to stay inside the size budget. The vortex is drawn as vector shapes in AniCraft.
"""
import json
import math
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from anim_clean import clean_frame, denoise, quantize_alpha  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
AC = Path(r"C:\Program Files\ArtCraft\AniCraft\anicraft-cli.exe")
SPRITES = ROOT / "assets-src" / "sprites"
ANICRAFT_DIR = ROOT / "assets-src" / "anicraft"
OUT_WEB = ROOT / "app" / "public" / "assets" / "anim"

QUALITY = 76
DENOISE = 0.5
INK = "#1E2430"
# Height of the cut-outs the motion recipes (paddings and translations in px) were tuned on.
REF_H = 460
# Upper bound for one TV loop; the colour quality steps down to QUALITY_FLOOR until the file fits it.
BUDGET_KB = 420
QUALITY_FLOOR = 70
# Alpha steps on the anti-aliased edge of a frame: the lossless alpha plane is the bulk of a loop.
ALPHA_LEVELS = 16


def ac(args: list[str]) -> str:
    res = subprocess.run([str(AC), *args], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if res.returncode != 0:
        raise SystemExit(f"anicraft-cli {' '.join(args[:2])} failed:\n{res.stdout[-800:]}\n{res.stderr[-800:]}")
    return res.stdout


def wave(i: int, n: int, cycles: float, phase: float = 0.0) -> float:
    """0 -> 1 -> 0 over each cycle (raised cosine)."""
    return 0.5 - 0.5 * math.cos(2 * math.pi * (cycles * i / n + phase))


def sine(i: int, n: int, cycles: float, phase: float = 0.0) -> float:
    return math.sin(2 * math.pi * (cycles * i / n + phase))


def pose(sx: float = 1.0, sy: float = 1.0, rot: float = 0.0, dx: float = 0.0, dy: float = 0.0) -> dict:
    return {"sx": round(sx, 5), "sy": round(sy, 5), "rotation": round(rot, 3), "dx": round(dx, 3), "dy": round(dy, 3)}


# ---- Loops: a periodic function of the frame index ------------------------------------------------------
LOOP_ANIMS: dict[str, dict] = {
    # Nikita «Привет»: calm breathing and a tiny sway
    "nikita_idle": {"fps": 8, "frames": 16, "at": lambda i, n: pose(1 + 0.010 * wave(i, n, 1), 1 - 0.014 * wave(i, n, 1), 1.1 * sine(i, n, 1))},
    # «Паника»: fast tremble (5 wobbles per second) with a slower panic pump
    "nikita_panic": {"fps": 20, "frames": 20, "at": lambda i, n: pose(1 + 0.025 * wave(i, n, 2), 1 - 0.030 * wave(i, n, 2), 2.5 * sine(i, n, 5, 0.25), 3.5 * sine(i, n, 5))},
    # «Ха-ха!»: belly laugh
    "mulyazh_smug": {"fps": 8, "frames": 16, "at": lambda i, n: pose(1 + 0.030 * wave(i, n, 5), 1 - 0.040 * wave(i, n, 5), 1.2 * sine(i, n, 5, 0.25))},
    # Defeated: shiver (4 wobbles per second) while slowly wilting
    "mulyazh_caught": {"fps": 16, "frames": 16, "at": lambda i, n: pose(1 + 0.020 * wave(i, n, 1), 1 - 0.030 * wave(i, n, 1), 2.0 * sine(i, n, 4, 0.25), 2.2 * sine(i, n, 4))},
    # Spam button: one hit per 8 frames at 16 fps — wind up over the button, slam, rebound
    "mulyazh_press": {"fps": 16, "frames": 16, "at": lambda i, n: PRESS_KEYS[i % (n // 2)]},
    # Registry volumes: a heavy two-step sway, the stack bouncing on each step
    "mulyazh_docs": {"fps": 8, "frames": 16, "at": lambda i, n: pose(1 + 0.014 * wave(i, n, 2), 1 - 0.020 * wave(i, n, 2), 3.2 * sine(i, n, 1), 5 * sine(i, n, 1), -5 * wave(i, n, 2))},
}

# One hit on the red button (8 frames): the first and the last pose are the loop point.
PRESS_KEYS = [
    pose(),                            # palm on the button
    pose(0.992, 1.022, -2, 0, -13),    # wind up
    pose(0.980, 1.036, -3.5, 2, -21),  # arm raised
    pose(1.046, 0.944, 3.2, -4, 6),    # slam: squash on the impact
    pose(1.036, 0.956, 2.6, -3, 5),    # impact held
    pose(0.996, 1.010, -1, 0, -4),     # rebound
    pose(1.008, 0.992, 0.6, 0, 2),
    pose(),                            # palm on the button again
]

# ---- «Победа»: one jump per loop on eased tweens; both ends are a still stand -------------------
VICTORY_KEYS = [  # (frame, pose, easing of the segment that starts here)
    (0, pose(), "QuadIn"),
    (2, pose(1.08, 0.92), "QuartOut"),            # anticipation: squash
    (4, pose(0.93, 1.09, -2, 0, -26), "SineOut"),  # launch: stretch, leaving the ground
    (8, pose(1, 1, -4, 0, -70), "SineIn"),         # apex
    (11, pose(0.96, 1.05, 1, 0, -24), "SineIn"),   # falling
    (12, pose(1.10, 0.90), "QuadOut"),             # landing squash
    (15, pose(0.985, 1.015), "QuadInOut"),         # recover
    (17, pose(), "Linear"),                        # still stand...
    (19, pose(), "Linear"),                        # ...held to the loop point
]
KEYED_ANIMS: dict[str, dict] = {
    "nikita_victory": {"fps": 20, "frames": 20, "keys": VICTORY_KEYS},
}

# Register all 7 additional playable employees with identical feet-anchored loops
for _emp in ("lesha", "denis", "dima", "irina", "andrey", "tatyana", "maks"):
    LOOP_ANIMS[f"{_emp}_idle"] = LOOP_ANIMS["nikita_idle"]
    LOOP_ANIMS[f"{_emp}_panic"] = LOOP_ANIMS["nikita_panic"]
    KEYED_ANIMS[f"{_emp}_victory"] = {"fps": 20, "frames": 20, "keys": VICTORY_KEYS}


def layer_ids(doc: Path) -> dict[str, int]:
    info = json.loads(ac(["info", str(doc)]))
    return {layer["name"]: layer["id"] for layer in info["layers"]}


def render_frames(doc: Path, name: str, n: int) -> Path:
    frames_dir = Path(tempfile.gettempdir()) / "fgis_work" / "frames" / name
    if frames_dir.exists():
        shutil.rmtree(frames_dir)
    frames_dir.mkdir(parents=True)
    ac(["exec", str(doc), "file.export_png_sequence", json.dumps({"dir": str(frames_dir), "from": 0, "to": n - 1, "scale": 1, "background": False, "confirm": True})])
    return frames_dir


def frames_to_webp(name: str, frames_dir: Path, n: int, w: int, h: int, fps: int, crop: tuple[int, int, int, int] | None) -> Path:
    files = sorted(frames_dir.glob("*.png"))
    if len(files) != n:
        raise SystemExit(f"{name}: expected {n} frames, got {len(files)}")
    frames = [quantize_alpha(denoise(clean_frame(Image.open(f).convert("RGBA")), DENOISE), ALPHA_LEVELS) for f in files]
    if any(fr.size != (w, h) for fr in frames):
        raise SystemExit(f"{name}: frame size {frames[0].size} != stage {(w, h)}")
    if crop:
        frames = [fr.crop(crop) for fr in frames]
    OUT_WEB.mkdir(parents=True, exist_ok=True)
    out = OUT_WEB / f"{name}.webp"
    q = QUALITY
    while True:
        frames[0].save(out, "WEBP", save_all=True, append_images=frames[1:], duration=round(1000 / fps), loop=0, quality=q, method=4)
        kb = out.stat().st_size / 1024
        if kb <= BUDGET_KB or q <= QUALITY_FLOOR:
            break
        q -= 3
    print(f"  {out.name:22s} {len(frames):2d} frames {frames[0].size[0]}x{frames[0].size[1]} @ {fps} fps  q{q}  {kb:6.1f} KB  {'OK' if kb <= BUDGET_KB else 'TOO BIG'}")
    return out


def build_symbol_loop(name: str, spec: dict, keys: list | None) -> Path:
    sprite = SPRITES / f"{name}.png"
    if not sprite.exists():
        print(f"skip {name}: {sprite.name} missing")
        raise SystemExit(1)
    sw, sh = Image.open(sprite).size
    k = sh / REF_H  # the recipes are written for a 460 px cut-out
    pad_x, pad_top, pad_bottom = round(44 * k), round(96 * k), round(14 * k)
    w, h = sw + pad_x * 2, sh + pad_top + pad_bottom
    feet_x, feet_y = w / 2, h - pad_bottom
    centre_y = feet_y - sh / 2
    n = spec["frames"]

    doc = ANICRAFT_DIR / f"{name}.anicraft"
    if doc.exists():
        doc.unlink()
    ac(["new", "--out", str(doc), "--width", str(w), "--height", str(h), "--fps", str(spec["fps"])])

    steps: list[dict] = [
        {"cmd": "file.import", "params": {"path": str(sprite), "cx": feet_x, "cy": centre_y, "layer": "active"}},
        {"cmd": "edit.select_all", "params": {}},
        {"cmd": "modify.convert_to_symbol", "params": {"name": "figure", "kind": "graphic"}},
        # the feet line is the pivot: squash, sway and rotation keep the figure on the ground
        {"cmd": "modify.transformation_point", "params": {"x": feet_x, "y": feet_y}},
        {"cmd": "timeline.insert_frame", "params": {"frame": 0, "count": n - 1, "advance": False}},
    ]

    def key_at(frame: int, p: dict) -> list[dict]:
        return [
            {"cmd": "timeline.insert_keyframe", "params": {"frame": frame, "advance": False}},
            {"cmd": "timeline.goto", "params": {"frame": frame}},
            {"cmd": "edit.select_all", "params": {}},
            {"cmd": "element.set_transform", "params": {"x": feet_x + p.get("dx", 0.0) * k, "y": centre_y + p.get("dy", 0.0) * k, "sx": p["sx"], "sy": p["sy"], "rotation": p.get("rotation", 0.0)}},
        ]

    if keys is None:
        for i in range(n):
            steps += key_at(i, spec["at"](i, n))
    else:
        for frame, p, _ease in keys:
            steps += key_at(frame, p)
        for frame, _p, ease in keys[:-1]:
            steps.append({"cmd": "timeline.create_tween", "params": {"frame": frame, "easing": ease}})

    script = ANICRAFT_DIR / f"{name}_script.json"
    script.write_text(json.dumps(steps, ensure_ascii=False), encoding="utf-8")
    ac(["run", str(doc), str(script), "--save", str(doc), "--in-place"])

    frames_dir = render_frames(doc, name, n)

    # One crop for every frame (the union of the artwork), bottom edge on the feet line
    boxes = [fr.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox() for fr in (Image.open(f) for f in sorted(frames_dir.glob("*.png")))]
    left = max(0, min(b[0] for b in boxes) - 3)
    top = max(0, min(b[1] for b in boxes) - 3)
    right = min(w, max(b[2] for b in boxes) + 3)
    bottom = min(h, max(feet_y + 2, max(b[3] for b in boxes) + 1))
    return frames_to_webp(name, frames_dir, n, w, h, spec["fps"], (left, top, right, bottom))


def spiral_arm(cx: float, cy: float, r_out: float, r_in: float, turns: float, width0: float, width1: float, phase: float) -> str:
    """Filled tapered band winding from the rim to the eye (a closed path around cx, cy)."""
    outer: list[tuple[float, float]] = []
    inner: list[tuple[float, float]] = []
    steps = 64
    for k in range(steps + 1):
        t = k / steps
        ang = phase + 2 * math.pi * turns * t
        r = r_out * (1 - t) + r_in * t
        half = width0 * (1 - t) ** 0.85 + width1
        px, py = r * math.cos(ang), r * math.sin(ang)
        outer.append((px + half * math.cos(ang), py + half * math.sin(ang)))
        inner.append((px - half * math.cos(ang), py - half * math.sin(ang)))
    pts = outer + inner[::-1]
    return "M " + " L ".join(f"{cx + x:.2f} {cy + y:.2f}" for x, y in pts) + " Z"


def build_vortex() -> Path:
    """Cartoon whirlpool: gradient pool, three tapering spiral arms turning 120° per loop (seamless
    thanks to the 3-fold symmetry) and three signed acts spiralling into the eye."""
    name = "vortex_spin"
    size, n, fps = 340, 16, 12
    c = size / 2
    r_pool, r_eye = 154, 44
    doc = ANICRAFT_DIR / f"{name}.anicraft"
    if doc.exists():
        doc.unlink()
    ac(["new", "--out", str(doc), "--width", str(size), "--height", str(size), "--fps", str(fps)])

    def poly(d: str, fill: str, stroke_w: float) -> dict:
        return {"cmd": "draw.path", "params": {"d": d, "fill": fill, "stroke": INK, "stroke_width": stroke_w, "object": True}}

    def radial(stops: list[dict]) -> dict:
        return {"cmd": "paint.set_fill", "params": {"type": "radial", "stops": stops, "selection": True}}

    def line(x0: float, y0: float, x1: float, y1: float, colour: str, width: float) -> dict:
        return {"cmd": "draw.line", "params": {"x0": x0, "y0": y0, "x1": x1, "y1": y1, "stroke": colour, "stroke_width": width, "object": True}}

    paper = 30
    act_origin: list[tuple[float, float]] = []
    ids: dict[str, int] = {}

    def run(steps: list[dict]) -> None:
        # every batch is persisted, so `info` can report the layer ids to the next batch
        script = ANICRAFT_DIR / f"{name}_script.json"
        script.write_text(json.dumps(steps, ensure_ascii=False), encoding="utf-8")
        ac(["run", str(doc), str(script), "--save", str(doc), "--in-place"])

    def on(layer: str) -> dict:
        """Select the artwork of one layer (and nothing else) at the playhead."""
        return {"cmd": "layer.select", "params": {"layer": ids[layer], "select": True}}

    def refresh() -> None:
        nonlocal ids
        ids = layer_ids(doc)

    def to_symbol(layer: str, symbol: str, px: float, py: float, next_layer: str | None = None) -> list[dict]:
        """Wrap one layer's artwork in a symbol with its transformation point at (px, py)."""
        steps = [
            on(layer),
            {"cmd": "modify.convert_to_symbol", "params": {"name": symbol, "kind": "graphic"}},
            {"cmd": "modify.transformation_point", "params": {"x": px, "y": py}},
            {"cmd": "edit.deselect", "params": {}},
        ]
        if next_layer:
            steps.append({"cmd": "layer.new", "params": {"name": next_layer}})
        return steps

    # pool (the only layer so far, so select_all is safe)
    run([
        {"cmd": "layer.rename", "params": {"name": "pool"}},
        {"cmd": "draw.ellipse", "params": {"x": c - r_pool, "y": c - r_pool, "w": r_pool * 2, "h": r_pool * 2, "fill": "#3B82F6", "stroke": INK, "stroke_width": 9, "object": True}},
        {"cmd": "edit.select_all", "params": {}},
        radial([{"offset": 0, "color": "#93C5FD"}, {"offset": 0.55, "color": "#3B82F6"}, {"offset": 1, "color": "#1D4ED8"}]),
        {"cmd": "edit.deselect", "params": {}},
        {"cmd": "layer.new", "params": {"name": "arms"}},
    ])
    refresh()
    steps = [poly(spiral_arm(c, c, r_pool - 34, r_eye + 4, 0.9, 24, 5, k * 2 * math.pi / 3), "#E0F2FE" if k != 1 else "#BAE6FD", 4.5) for k in range(3)]
    run(steps + to_symbol("arms", "arms", c, c, "act0"))
    for k in range(3):
        refresh()
        x0, y0 = c + 170, c - 10 - k * 12
        act_origin.append((x0 + paper * 0.9, y0 + paper * 0.75))
        run([
            poly(f"M {x0} {y0} H {x0 + paper * 1.3} L {x0 + paper * 1.8} {y0 + paper * 0.5} V {y0 + paper * 1.5} H {x0} Z", "#FFFFFF", 3),
            poly(f"M {x0 + paper * 1.3} {y0} V {y0 + paper * 0.5} H {x0 + paper * 1.8} Z", "#E2E8F0", 3),
            line(x0 + 5, y0 + paper * 0.55, x0 + paper * 1.1, y0 + paper * 0.55, "#EA580C", 3.5),
            line(x0 + 5, y0 + paper * 0.85, x0 + paper * 1.2, y0 + paper * 0.85, INK, 2.5),
            line(x0 + 5, y0 + paper * 1.15, x0 + paper * 0.9, y0 + paper * 1.15, INK, 2.5),
        ] + to_symbol(f"act{k}", f"act{k}", *act_origin[k], "eye" if k == 2 else f"act{k + 1}"))
    refresh()
    run([
        {"cmd": "draw.ellipse", "params": {"x": c - r_eye, "y": c - r_eye, "w": r_eye * 2, "h": r_eye * 2, "fill": "#0F172A", "stroke": INK, "stroke_width": 6, "object": True}},
        on("eye"),  # only the eye: select_all would repaint the pool with the dark gradient too
        radial([{"offset": 0, "color": "#1E293B"}, {"offset": 0.7, "color": "#0F172A"}, {"offset": 1, "color": "#020617"}]),
        {"cmd": "edit.deselect", "params": {}},
    ])

    # arms: one linear turn of 120°; the closing frame stays out of the export.
    # The still layers (pool, eye) need their single keyframe stretched over the whole loop.
    steps = [
        {"cmd": "timeline.insert_frame", "params": {"layer": ids["pool"], "frame": 0, "count": n, "advance": False}},
        {"cmd": "timeline.insert_frame", "params": {"layer": ids["eye"], "frame": 0, "count": n, "advance": False}},
        {"cmd": "timeline.insert_frame", "params": {"layer": ids["arms"], "frame": 0, "count": n, "advance": False}},
        {"cmd": "timeline.goto", "params": {"frame": n}},
        {"cmd": "timeline.insert_keyframe", "params": {"layer": ids["arms"], "frame": n, "advance": False}},
        on("arms"),
        {"cmd": "element.set_transform", "params": {"x": c, "y": c, "sx": 1, "sy": 1, "rotation": 120}},
        {"cmd": "timeline.goto", "params": {"frame": 0}},
        on("arms"),
        {"cmd": "element.set_transform", "params": {"x": c, "y": c, "sx": 1, "sy": 1, "rotation": 0}},
        {"cmd": "timeline.create_tween", "params": {"layer": ids["arms"], "frame": 0, "easing": "Linear"}},
    ]
    # acts: keyed on every frame — born at the rim, spiralled into the eye, faded out over it
    for k in range(3):
        steps.append({"cmd": "timeline.insert_frame", "params": {"layer": ids[f"act{k}"], "frame": 0, "count": n - 1, "advance": False}})
    for i in range(n):
        steps.append({"cmd": "timeline.goto", "params": {"frame": i}})
        for k in range(3):
            u = (i / n + k / 3) % 1
            ang = k * 2 * math.pi / 3 - 0.2 + 2 * math.pi * 1.15 * u
            r = (r_pool - 22) * (1 - u) ** 1.25 + 10
            s = 1 - 0.86 * u
            fade = min(1.0, u / 0.07) * min(1.0, (1 - u) / 0.16)
            steps += [
                {"cmd": "timeline.insert_keyframe", "params": {"layer": ids[f"act{k}"], "frame": i, "advance": False}},
                on(f"act{k}"),
                {"cmd": "element.set_transform", "params": {"x": round(c + r * math.cos(ang), 2), "y": round(c + r * math.sin(ang), 2), "sx": round(s, 4), "sy": round(s, 4), "rotation": round(math.degrees(ang) + 100, 2)}},
                {"cmd": "element.set_alpha", "params": {"alpha": round(fade, 3)}},
            ]
    run(steps)
    return frames_to_webp(name, render_frames(doc, name, n), n, size, size, fps, (6, 6, size - 6, size - 6))


def prune() -> None:
    """Delete the loops (and their documents) of poses the game does not use any more."""
    keep = set(LOOP_ANIMS) | set(KEYED_ANIMS) | {"vortex_spin"}
    for folder, exts in ((OUT_WEB, (".webp",)), (ANICRAFT_DIR, (".anicraft", "_script.json"))):
        if not folder.exists():
            continue
        for f in sorted(folder.glob("*")):
            if not f.is_file():
                continue
            name = f.name[: -len("_script.json")] if f.name.endswith("_script.json") else f.stem
            if name not in keep and f.name.endswith(exts):
                f.unlink()
                print(f"  removed stale {f.relative_to(ROOT)}")


def main(argv: list[str]) -> int:
    only = set(argv[1:])
    ANICRAFT_DIR.mkdir(parents=True, exist_ok=True)
    if not only:
        prune()
    for name, spec in LOOP_ANIMS.items():
        if only and name not in only:
            continue
        build_symbol_loop(name, spec, None)
    for name, spec in KEYED_ANIMS.items():
        if only and name not in only:
            continue
        build_symbol_loop(name, spec, spec["keys"])
    if not only or "vortex_spin" in only:
        build_vortex()
    if not only:
        print("loops done — now refresh the manifest: python -I scripts/build_art.py manifest")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv))

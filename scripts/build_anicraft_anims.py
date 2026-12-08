import json
import math
import subprocess
from pathlib import Path

ROOT = Path(r"c:\Users\Андрей\Downloads\Корпоратив")
AC = r"C:\Program Files\ArtCraft\AniCraft\anicraft-cli.exe"
SPRITES = ROOT / "assets-src" / "sprites"
ANICRAFT_DIR = ROOT / "assets-src" / "anicraft"
OUT_WEB = ROOT / "app" / "public" / "assets" / "anim"

ANICRAFT_DIR.mkdir(parents=True, exist_ok=True)
OUT_WEB.mkdir(parents=True, exist_ok=True)


def affine(sx: float = 1.0, sy: float = 1.0, deg: float = 0.0, tx: float = 0.0, ty: float = 0.0):
    rad = math.radians(deg)
    cos_a = math.cos(rad)
    sin_a = math.sin(rad)
    return {
        "a": round(sx * cos_a, 5),
        "b": round(sx * sin_a, 5),
        "c": round(-sy * sin_a, 5),
        "d": round(sy * cos_a, 5),
        "e": round(tx, 3),
        "f": round(ty, 3),
        "origin": "center",
    }


def build_anim(name: str, sprite_file: str, w: int, h: int, total_frames: int, keyframes: list[tuple[int, dict]]):
    """
    Build a real .anicraft document via anicraft-cli and export transparent animated WebP.
    keyframes: list of (0-based frame index, transform dict delta relative to previous keyframe)
    """
    doc_path = ANICRAFT_DIR / f"{name}.anicraft"
    script_path = ANICRAFT_DIR / f"{name}_script.json"
    webp_path = OUT_WEB / f"{name}.webp"
    sprite_path = (SPRITES / sprite_file).resolve()

    # 1. Create fresh AniCraft document
    doc_path.unlink(missing_ok=True)
    subprocess.run(
        [AC, "new", "--out", str(doc_path), "--width", str(w), "--height", str(h), "--fps", "24"],
        check=True,
        capture_output=True,
        text=True,
    )

    # 2. Build JSON command script
    # Note: timeline.insert_frame extends the span, then insert_keyframe creates keys at exact 0-based frames.
    steps = [
        {
            "cmd": "file.import",
            "params": {
                "path": str(sprite_path),
                "cx": w / 2.0,
                "cy": h * 0.54,
                "layer": "active",
            },
        },
        {
            "cmd": "timeline.insert_frame",
            "params": {"frame": 0, "count": total_frames - 1, "advance": False},
        },
    ]

    # Insert keyframes & apply incremental transforms
    for idx, (frame, xform) in enumerate(keyframes):
        if frame > 0:
            steps.append(
                {
                    "cmd": "timeline.insert_keyframe",
                    "params": {"frame": frame, "advance": False},
                }
            )
            steps.append({"cmd": "timeline.goto", "params": {"frame": frame}})
            steps.append({"cmd": "edit.select_all", "params": {}})
            if xform:
                # Apply scale/rot around center, and translation via e/f in stage space
                e_val = xform.pop("tx", 0.0)
                f_val = xform.pop("ty", 0.0)
                if any(k in xform for k in ("a", "b", "c", "d")):
                    steps.append({"cmd": "modify.transform", "params": xform})
                if e_val != 0.0 or f_val != 0.0:
                    steps.append(
                        {
                            "cmd": "modify.transform",
                            "params": {"a": 1.0, "b": 0.0, "c": 0.0, "d": 1.0, "e": e_val, "f": f_val},
                        }
                    )

    # Add smooth classic tweens between keyframes
    for idx in range(len(keyframes) - 1):
        start_f = keyframes[idx][0]
        steps.append(
            {
                "cmd": "timeline.create_tween",
                "params": {"frame": start_f, "easing": "QuadInOut"},
            }
        )

    script_path.write_text(json.dumps(steps, indent=2), encoding="utf-8")

    # 3. Run script in AniCraft headless engine
    res = subprocess.run(
        [AC, "run", str(doc_path), str(script_path), "--save", str(doc_path), "--in-place"],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        print(f"ERROR running script for {name}:\nSTDOUT: {res.stdout}\nSTDERR: {res.stderr}")
        raise SystemExit(1)

    # 4. Export lossless transparent animated WebP
    res_exp = subprocess.run(
        [
            AC,
            "webp",
            str(doc_path),
            "--out",
            str(webp_path),
            "--from",
            "1",
            "--to",
            str(total_frames),
            "--scale",
            "0.75",
            "--loop",
            "forever",
            "--background",
            "no",
            "--overwrite",
            "yes",
        ],
        capture_output=True,
        text=True,
    )
    if res_exp.returncode != 0:
        print(f"ERROR exporting webp for {name}:\n{res_exp.stderr}")
        raise SystemExit(1)

    print(f"Built {name}.anicraft -> {webp_path.name} ({webp_path.stat().st_size // 1024} KB)")


def main():
    # 1. Nikita Idle: gentle breathing squash-stretch + friendly sway
    build_anim(
        "nikita_idle",
        "nikita_idle.png",
        320,
        500,
        24,
        [
            (0, {}),
            (11, {**affine(sx=1.03, sy=0.97, deg=2.2), "tx": 0, "ty": 6}),
            (23, {**affine(sx=1 / 1.03, sy=1 / 0.97, deg=-2.2), "tx": 0, "ty": -6}),
        ],
    )

    # 2. Nikita Panic: frantic cartoon tremble!
    build_anim(
        "nikita_panic",
        "nikita_panic.png",
        320,
        500,
        12,
        [
            (0, {}),
            (3, {**affine(sx=1.04, sy=0.96, deg=-4.0), "tx": -6, "ty": 4}),
            (6, {**affine(sx=0.96 / 1.04, sy=1.04 / 0.96, deg=8.0), "tx": 12, "ty": -6}),
            (9, {**affine(sx=1.04 / 0.96, sy=0.96 / 1.04, deg=-8.0), "tx": -12, "ty": 6}),
            (11, {**affine(sx=1 / 1.04, sy=1 / 0.96, deg=4.0), "tx": 6, "ty": -4}),
        ],
    )

    # 3. Nikita Victory: joyful cartoon jump!
    build_anim(
        "nikita_victory",
        "nikita_victory.png",
        360,
        520,
        20,
        [
            (0, {}),
            (5, {**affine(sx=1.06, sy=0.93, deg=0), "tx": 0, "ty": 10}),
            (11, {**affine(sx=0.94 / 1.06, sy=1.08 / 0.93, deg=3.5), "tx": 0, "ty": -34}),
            (19, {**affine(sx=1 / 0.94, sy=1 / 1.08, deg=-3.5), "tx": 0, "ty": 24}),
        ],
    )

    # 4. Mulyazh Steal: mischievous swagger bounce holding the stolen FGIS TP folder!
    build_anim(
        "mulyazh_steal",
        "mulyazh_steal.png",
        360,
        500,
        20,
        [
            (0, {}),
            (5, {**affine(sx=1.05, sy=0.95, deg=-3.5), "tx": -8, "ty": 8}),
            (12, {**affine(sx=0.97 / 1.05, sy=1.04 / 0.95, deg=7.0), "tx": 16, "ty": -14}),
            (19, {**affine(sx=1 / 0.97, sy=1 / 1.04, deg=-3.5), "tx": -8, "ty": 6}),
        ],
    )

    # 5. Mulyazh Caught: comical defeated trembling!
    build_anim(
        "mulyazh_caught",
        "mulyazh_caught.png",
        360,
        500,
        12,
        [
            (0, {}),
            (3, {**affine(sx=1.03, sy=0.97, deg=-3.5), "tx": -5, "ty": 3}),
            (6, {**affine(sx=0.97 / 1.03, sy=1.03 / 0.97, deg=7.0), "tx": 10, "ty": -3}),
            (9, {**affine(sx=1.03 / 0.97, sy=0.97 / 1.03, deg=-7.0), "tx": -10, "ty": 3}),
            (11, {**affine(sx=1 / 1.03, sy=1 / 0.97, deg=3.5), "tx": 5, "ty": -3}),
        ],
    )


if __name__ == "__main__":
    main()

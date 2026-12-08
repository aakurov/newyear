from collections import deque
from pathlib import Path
from PIL import Image

ROOT = Path(r"c:\Users\Андрей\Downloads\Корпоратив")
OUT = ROOT / "assets-src" / "sprites"
OUT.mkdir(parents=True, exist_ok=True)


def flood_remove_bg(im: Image.Image, tol: int = 34) -> Image.Image:
    """Remove outer cream/off-white background via BFS from edges, preserving interior whites."""
    rgba = im.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size

    # Sample background color from top-left corner
    br, bg, bb, _ = px[2, 2]
    visited = [[False] * w for _ in range(h)]
    q = deque()

    def is_bg(x: int, y: int) -> bool:
        r, g, b, _ = px[x, y]
        # Match warm cream background OR thin horizontal guide lines (light gray/beige)
        if abs(r - br) <= tol and abs(g - bg) <= tol and abs(b - bb) <= tol:
            return True
        # Light gray guide lines (all channels high & close to each other)
        if r > 185 and g > 180 and b > 170 and max(r, g, b) - min(r, g, b) < 28:
            return True
        return False

    for x in range(w):
        for y in (0, h - 1):
            if is_bg(x, y) and not visited[y][x]:
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg(x, y) and not visited[y][x]:
                visited[y][x] = True
                q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                if is_bg(nx, ny):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Trim transparent margins
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    return rgba


def slice_sheet(src_path: Path, prefix: str, pose_names: list[str], y_top_frac: float = 0.13, y_bot_frac: float = 0.89):
    im = Image.open(src_path)
    w, h = im.size
    col_w = w // 4
    y0 = int(h * y_top_frac)
    y1 = int(h * y_bot_frac)

    for i, name in enumerate(pose_names):
        x0 = i * col_w + (18 if prefix == "mulyazh" and i == 1 else 0)
        x1 = (i + 1) * col_w if i < 3 else w
        crop = im.crop((x0, y0, x1, y1))
        clean = flood_remove_bg(crop, tol=36)
        # Normalize height to ~420px for crisp lightweight game sprites
        clean.thumbnail((360, 440), Image.Resampling.LANCZOS)
        out_path = OUT / f"{prefix}_{name}.png"
        clean.save(out_path, "PNG", optimize=True)
        print(f"Saved {out_path.name} ({clean.size[0]}x{clean.size[1]}, {out_path.stat().st_size} bytes)")


def main():
    slice_sheet(
        ROOT / "concepts" / "03_character_nikita_v3.jpg",
        "nikita",
        ["idle", "panic", "help", "victory"],
        y_top_frac=0.14,
        y_bot_frac=0.89,
    )
    slice_sheet(
        ROOT / "concepts" / "04_character_mulyazh_v3.jpg",
        "mulyazh",
        ["smug", "steal", "trap", "caught"],
        y_top_frac=0.14,
        y_bot_frac=0.89,
    )


if __name__ == "__main__":
    main()

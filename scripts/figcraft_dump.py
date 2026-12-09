"""Read a FigCraft document without the GUI: pages, frames, an exact layout tree and embedded images.

    python scripts/figcraft_dump.py info   assets-src/figcraft/fgis-redesign.figcraft
    python scripts/figcraft_dump.py tree   <file> <frameId> [--out tree.txt] [--maxdepth 9]
    python scripts/figcraft_dump.py images <file> [--out assets-src/figcraft/export]

A `.figcraft` is a zip with `document.json` (flat `nodes` keyed by id, `transform` = [a, b, c, d, tx, ty]
relative to the parent) and `images/<sha256>` holding the original image bytes.
"""
import argparse
import hashlib
import json
import os
import sys
import zipfile

FONT_WEIGHT = {"Black": 900, "Extra Bold": 800, "Bold": 700, "Semi Bold": 600, "SemiBold": 600, "Medium": 500, "Regular": 400, "Normal": 400, "Light": 300}


def load(path):
    with zipfile.ZipFile(path) as z:
        doc = json.loads(z.read("document.json"))
        images = {n[len("images/"):]: z.read(n) for n in z.namelist() if n.startswith("images/")}
    return doc, images


def hex_color(color):
    return "#%02X%02X%02X" % tuple(round(c * 255) for c in (color["r"], color["g"], color["b"])) + (
        "" if color.get("a", 1) >= 0.999 else " a=%.2f" % color["a"]
    )


def paint(paints):
    out = []
    for p in paints or []:
        if not p.get("visible", True) or p.get("opacity", 1) == 0:
            continue
        if p["type"] == "solid":
            out.append(hex_color(p["color"]) + ("" if p.get("opacity", 1) >= 0.999 else " a=%.2f" % p["opacity"]))
        else:
            out.append("%s:%s" % (p["type"], p.get("image", "")[:10] or p.get("gradient") and "gradient"))
    return " ".join(out)


def describe(n, x, y):
    parts = [n["type"][:4], "%g,%g %g×%g" % (x, y, n.get("width", 0), n.get("height", 0))]
    if n.get("fills"):
        f = paint(n["fills"])
        if f:
            parts.append("bg " + f)
    if n.get("strokes"):
        s = paint(n["strokes"])
        st = n.get("stroke", {})
        if s:
            parts.append("bd %s %g%s" % (s, st.get("weight", 1), "" if st.get("align", "inside") == "inside" else " " + st["align"]))
        if st.get("dashes"):
            parts.append("dash %s" % st["dashes"])
    c = n.get("corners")
    if c and c.get("radii"):
        r = c["radii"]
        parts.append("r " + "/".join("%g" % v for v in r) if len(set(r)) > 1 else "r %g" % r[0])
    if n.get("opacity", 1) != 1:
        parts.append("op %.2f" % n["opacity"])
    if n["type"] == "text":
        st = n["style"]
        weight = FONT_WEIGHT.get(st.get("font_style"), st.get("font_style"))
        parts.append('«%s» %g/%s %s lh=%s al=%s' % (
            n["characters"].replace("\n", "⏎"), st["font_size"], weight, paint(n.get("fills")) or paint(st.get("fills")),
            (st.get("line_height") or {}).get("value"), n.get("align_h", "left")[0]))
        if n.get("auto_resize"):
            parts.append("fit " + n["auto_resize"])
    cl = n.get("child_layout") or {}
    sized = [k for k in ("sizing_h", "sizing_v") if cl.get(k) not in (None, "fixed")]
    if sized:
        parts.append("layout " + " ".join("%s=%s" % (k[-1], cl[k]) for k in sized))
    for i in n.get("interactions", []):
        acts = ",".join("%s %s" % (a["type"], a.get("dest", "")) for a in i["actions"])
        parts.append("%s → %s" % (i["trigger"]["type"], acts))
    return " | ".join(parts)


def tree(doc, root_id, out, maxdepth=9):
    nodes = doc["nodes"]

    def walk(nid, px, py, depth):
        n = nodes.get(str(nid))
        if n is None:
            return
        t = n.get("transform") or [1, 0, 0, 1, 0, 0]
        x, y = px + t[4], py + t[5]
        print("%s#%d %s  %s" % ("  " * depth, n["id"], n["name"], describe(n, x, y)), file=out)
        if depth < maxdepth:
            for ch in n.get("children", []):
                walk(ch, x, y, depth + 1)

    walk(root_id, 0, 0, 0)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["info", "tree", "images"])
    ap.add_argument("file")
    ap.add_argument("frame_id", nargs="?")
    ap.add_argument("--out")
    ap.add_argument("--maxdepth", type=int, default=9)
    a = ap.parse_args()
    doc, images = load(a.file)
    nodes = doc["nodes"]
    if a.command == "info":
        for pid in doc["pages"]:
            page = nodes[str(pid)]
            print("## %s %s" % (pid, page["name"]))
            for ch in page.get("children", []):
                n = nodes.get(str(ch), {})
                if n.get("type") == "frame":
                    print("  %5s %4gx%-4g %s" % (ch, n.get("width"), n.get("height"), n["name"]))
    elif a.command == "tree":
        out = open(a.out, "w", encoding="utf-8") if a.out else sys.stdout
        tree(doc, int(a.frame_id), out, a.maxdepth)
        if a.out:
            out.close()
            print(a.out)
    else:
        index = {e["hash"]: e for e in doc["imageIndex"]}
        usage = {}
        for n in nodes.values():
            for f in (n.get("fills") or []) + (n.get("strokes") or []):
                if f.get("type") == "image":
                    usage.setdefault(f["image"], []).append(n)
        if a.out:
            os.makedirs(a.out, exist_ok=True)
        for h, data in sorted(images.items()):
            e = index.get(h, {})
            uses = usage.get(h, [])
            where = "; ".join("%s (%gx%g)" % (n["name"], n.get("width", 0), n.get("height", 0)) for n in uses[:3])
            print("%s %4dx%-4d %7d B  %d use(s)  %s" % (h[:12], e.get("width", "?"), e.get("height", "?"), len(data), len(uses), where))
            if a.out:
                head = data[:16]
                ext = "webp" if head[8:12] == b"WEBP" else "jpg" if head[:2] == b"\xff\xd8" else "png" if head[:8] == b"\x89PNG\r\n\x1a\n" else "bin"
                with open(os.path.join(a.out, "%s.%s" % (h[:16], ext)), "wb") as fh:
                    fh.write(data)


if __name__ == "__main__":
    main()

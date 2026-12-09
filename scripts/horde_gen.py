"""Client for the crowd-sourced AI Horde (https://stablehorde.net) - free image models.

Slow (low priority without kudos), best for overnight/background batches. Anonymous access was
rejected at the time of writing (`InvalidAPIKey`), so register a free key at stablehorde.net/register
and pass it with `--key` or the `HORDE_API_KEY` environment variable.

  python -I scripts/horde_gen.py t2i --model "Flux.1-Schnell fp8 (Compact)" --prompt "..." --w 1344 --h 768 --out OUT.png
  python -I scripts/horde_gen.py i2i --image SRC.png --prompt "..." --denoise 0.7 --out OUT.png [--mask MASK.png]
"""
import argparse
import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

API = "https://stablehorde.net/api/v2"
ANON_KEY = "0000000000000000000000000000000000"
API_KEY = os.environ.get("HORDE_API_KEY") or ANON_KEY
AGENT = "fgis-tp-hunt-art:1.0:https://github.com/aakurov/newyear"


def call(method: str, path: str, body=None, timeout: int = 60):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method)
    req.add_header("apikey", API_KEY)
    req.add_header("Client-Agent", AGENT)
    req.add_header("Content-Type", "application/json")
    req.add_header("Accept", "application/json")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def b64_img(path: str) -> str:
    return base64.b64encode(Path(path).read_bytes()).decode("ascii")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["t2i", "i2i"])
    ap.add_argument("--prompt", required=True)
    ap.add_argument("--neg", default="photo, photorealistic, 3d render, blurry, low quality, text, watermark, signature, extra limbs, deformed hands")
    ap.add_argument("--model", default="Flux.1-Schnell fp8 (Compact)")
    ap.add_argument("--image")
    ap.add_argument("--mask")
    ap.add_argument("--denoise", type=float, default=0.7)
    ap.add_argument("--steps", type=int, default=4)
    ap.add_argument("--cfg", type=float, default=1.0)
    ap.add_argument("--sampler", default="k_euler")
    ap.add_argument("--w", type=int, default=1024)
    ap.add_argument("--h", type=int, default=1024)
    ap.add_argument("--seed", type=str, default=None)
    ap.add_argument("--out", required=True)
    ap.add_argument("--max-wait", type=int, default=7200)
    ap.add_argument("--key", default=None, help="AI Horde API key (overrides HORDE_API_KEY)")
    args = ap.parse_args()
    if args.key:
        global API_KEY
        API_KEY = args.key

    params = {
        "sampler_name": args.sampler,
        "cfg_scale": args.cfg,
        "height": args.h,
        "width": args.w,
        "karras": False,
        "steps": args.steps,
        "n": 1,
        "hires_fix": False,
    }
    if args.mode == "i2i":
        params["denoising_strength"] = args.denoise
    body = {
        "prompt": args.prompt,
        "params": params,
        "nsfw": False,
        "censor_nsfw": True,
        "models": [args.model],
        "r2": True,
    }
    if args.neg:
        body["negative_prompt"] = args.neg
    if args.seed:
        params["seed"] = args.seed
    if args.mode == "i2i":
        body["source_image"] = b64_img(args.image)
        body["source_processing"] = "img2img"
        if args.mask:
            body["source_mask"] = b64_img(args.mask)

    t0 = time.time()
    try:
        job = call("POST", "/generate/async", body)
    except urllib.error.HTTPError as e:
        print("ERROR submit HTTP", e.code, e.read().decode("utf-8", "replace")[:500], flush=True)
        return 1
    if "id" not in job:
        print("ERROR submit:", json.dumps(job)[:500], flush=True)
        return 1
    jid = job["id"]
    print(f"submitted {jid} kudos={job.get('kudos')} model={args.model}", flush=True)

    last = ""
    while True:
        time.sleep(10)
        try:
            st = call("GET", f"/generate/check/{jid}")
        except Exception as e:  # transient network hiccups are normal on long waits
            print("poll error", type(e).__name__, str(e)[:120], flush=True)
            time.sleep(20)
            continue
        line = f"wait={st.get('wait_time')}s pos={st.get('queue_position')} processing={st.get('processing')} done={st.get('done')} elapsed={time.time() - t0:.0f}s"
        if line != last:
            print(line, flush=True)
            last = line
        if st.get("done"):
            break
        if time.time() - t0 > args.max_wait:
            print("ERROR timeout waiting for job", jid, flush=True)
            return 2

    res = call("GET", f"/generate/status/{jid}")
    gens = res.get("generations") or []
    if not gens:
        print("ERROR no generations:", json.dumps(res)[:500], flush=True)
        return 1
    g = gens[0]
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(g["img"], headers={"User-Agent": AGENT}), timeout=120) as r:
        out.write_bytes(r.read())
    print(f"OK horde -> {out} seed={g.get('seed')} model={g.get('model')} worker={g.get('worker_name')} bytes={out.stat().st_size} in {time.time() - t0:.0f}s", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())

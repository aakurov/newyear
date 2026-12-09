"""Thin CLI wrapper over public Gradio image-model spaces (anonymous access, no token).

Usage (always run isolated, never from inside a download folder):
  python -I scripts/hf_gen.py kontext --image REF.png --prompt "..." --out OUT.png [--seed N] [--steps 28] [--guidance 2.5]
  python -I scripts/hf_gen.py qwen    --image REF1.png [--image REF2.png] --prompt "..." --out OUT.png [--w 1328 --h 928] [--seed N]
  python -I scripts/hf_gen.py schnell --prompt "..." --out OUT.png [--w 1344 --h 768] [--seed N]
"""
import argparse
import shutil
import sys
import time
import warnings
from pathlib import Path

warnings.filterwarnings("ignore")


def as_path(x):
    """gradio_client returns file outputs as a plain path string, or as a dict {path,url,...} depending on version."""
    if isinstance(x, dict):
        return x.get("path") or x.get("url")
    if isinstance(x, (list, tuple)):
        return as_path(x[0]) if x else None
    return x


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("model", choices=["kontext", "qwen", "schnell"])
    ap.add_argument("--image", action="append", default=[])
    ap.add_argument("--prompt", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--seed", type=int, default=None)
    ap.add_argument("--steps", type=int, default=None)
    ap.add_argument("--guidance", type=float, default=None)
    ap.add_argument("--w", type=int, default=None)
    ap.add_argument("--h", type=int, default=None)
    ap.add_argument("--timeout", type=int, default=1500)
    args = ap.parse_args()

    from gradio_client import Client, handle_file

    t0 = time.time()
    if args.model == "kontext":
        c = Client("black-forest-labs/FLUX.1-Kontext-Dev", verbose=False)
        kw = {}
        if args.seed is not None:
            kw.update(seed=args.seed, randomize_seed=False)
        if args.guidance is not None:
            kw["guidance_scale"] = args.guidance
        if args.steps is not None:
            kw["steps"] = args.steps
        res, seed = c.predict(handle_file(args.image[0]), args.prompt, api_name="/infer", **kw)
        local = as_path(res)
        out_seed = seed
    elif args.model == "qwen":
        c = Client("Qwen/Qwen-Image-Edit-2509", verbose=False)
        kw = {}
        if args.seed is not None:
            kw.update(seed=args.seed, randomize_seed=False)
        if args.steps is not None:
            kw["num_inference_steps"] = args.steps
        if args.w is not None:
            kw["width"] = args.w
        if args.h is not None:
            kw["height"] = args.h
        kw["rewrite_prompt"] = False
        res, out_seed = c.predict([handle_file(p) for p in args.image], args.prompt, api_name="/infer", **kw)
        first = res[0] if isinstance(res, list) and res else res
        local = as_path(first.get("image", first) if isinstance(first, dict) else first)
    else:
        c = Client("black-forest-labs/FLUX.1-schnell", verbose=False)
        kw = {}
        if args.seed is not None:
            kw.update(seed=args.seed, randomize_seed=False)
        if args.w is not None:
            kw["width"] = args.w
        if args.h is not None:
            kw["height"] = args.h
        res, out_seed = c.predict(args.prompt, api_name="/infer", **kw)
        local = as_path(res)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(local, out)
    print(f"OK {args.model} -> {out} seed={out_seed} bytes={out.stat().st_size} in {time.time() - t0:.1f}s", flush=True)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # surface a compact, greppable error line
        print(f"ERROR {type(e).__name__}: {str(e)[:600]}", flush=True)
        sys.exit(1)

"""usage: gen.py OUT_DIR --chars a b --seeds 1 2 ..."""
import os, argparse, sys, time
from pathlib import Path
sys.path.insert(0, os.path.expanduser(os.environ.get("TAOTAO_SKILL", "~/.claude/skills/taotao-chan")) + "/scripts")
sys.path.insert(0, os.path.expanduser(os.environ.get("TAOTAO_SKILL", "~/.claude/skills/taotao-chan")) + "/scripts/avatar")
sys.path.insert(0, str(Path(__file__).parent))
import common  # noqa
from gen_character import load
from chars import CHARS, NEGATIVE, prompt
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--chars", nargs="+", default=list(CHARS))
ap.add_argument("--seeds", nargs="+", type=int, default=[11, 22, 33]); args = ap.parse_args()
import torch
out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
pipe = load()
for c in args.chars:
    for s in args.seeds:
        p = out / f"{c}_seed{s}.png"
        if p.exists(): continue
        t = time.time()
        img = pipe(prompt(c), negative_prompt=NEGATIVE, generator=torch.Generator("cpu").manual_seed(s),
                   width=896, height=1152, num_inference_steps=28, guidance_scale=5.0).images[0]
        img.save(p); print("saved", p.name, f"{time.time()-t:.0f}s", flush=True)

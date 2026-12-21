"""Inpaint expression frames around the face of a picked portrait.
usage: expr.py SPEC.json OUT_DIR [--chars ..] [--only half,open,sad,smug,surprised]
SPEC[cid] = {"base": path, "mouth": [cx,cy,rx,ry], "brows": [x0,y0,x1,y1] }
Writes OUT_DIR/<cid>/<expr>_s<seed>.png (full canvas, only the masked area differs)."""
import os, argparse, json, sys
from pathlib import Path
sys.path.insert(0, os.path.expanduser(os.environ.get("TAOTAO_SKILL", "~/.claude/skills/taotao-chan")) + "/scripts"); sys.path.insert(0, os.path.expanduser(os.environ.get("TAOTAO_SKILL", "~/.claude/skills/taotao-chan")) + "/scripts/avatar")
sys.path.insert(0, str(Path(__file__).parent))
import common  # noqa
from PIL import Image, ImageDraw, ImageFilter
from chars import CHARS, NEGATIVE, prompt
# expr: (replacement for the mood/mouth tags, extra negative, strength, mask kind, seeds)
EXPR = {
    "half": ("talking, small open mouth, :o, smile", "closed mouth", 0.85, "mouth", [1]),
    "open": ("happy, open mouth, :d, smile, laughing", "closed mouth", 0.9, "mouth", [1]),
    "surprised": ("surprised, open mouth, :o, wide-eyed", "closed mouth, smile", 0.9, "mouth", [1]),
    "smug": ("smug, smirk, closed mouth, :3, confident", "open mouth, teeth", 0.85, "mouth", [1]),
    "blink": ("closed eyes, smile, closed mouth, ^_^", "open eyes, pupils, iris, open mouth", 1.0, "eyes", [1, 2, 3]),
    "sadm": ("sad, frown, worried, closed mouth", "smile, open mouth, happy", 0.88, "mouth", [1, 2]),
    "open2": ("happy, open mouth, :d, smile, laughing", "closed mouth", 0.9, "mouth", [2, 3]),
    "sad": ("sad, frown, worried, furrowed brow, closed mouth, tearing up", "smile, open mouth, happy", 0.72, "face", [1, 2]),
}
MOODS = ["confident smile", "light smile", "smile", "smirk", "closed mouth", "blush", "cheerful", "calm", "cool", "energetic", "smart", "cute", "mischievous", "relaxed", "elegant"]
def mood_prompt(cid, new):
    tags = [t.strip() for t in CHARS[cid].split(",")]
    tags = [t for t in tags if t not in MOODS]
    return prompt(cid).replace(CHARS[cid], new + ", " + ", ".join(tags))
ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("out"); ap.add_argument("--chars", nargs="+"); ap.add_argument("--only")
a = ap.parse_args()
spec = json.load(open(a.spec)); chars = a.chars or list(spec)
only = a.only.split(",") if a.only else list(EXPR)
import torch
from diffusers import StableDiffusionXLInpaintPipeline
from gen_character import load
pipe = load(StableDiffusionXLInpaintPipeline)
C = 768
for cid in chars:
    sp = spec[cid]; base = Image.open(sp["base"]).convert("RGB")
    cx, cy, rx, ry = sp["mouth"]
    ey = (sp["brows"][1] + sp["brows"][3]) // 2
    x0 = max(0, min(base.width - C, cx - C // 2)); y0 = max(0, min(base.height - C, (ey + cy) // 2 - C // 2))
    crop = base.crop((x0, y0, x0 + C, y0 + C))
    od = Path(a.out) / cid; od.mkdir(parents=True, exist_ok=True)
    for name in only:
        new, eneg, strength, kind, seeds = EXPR[name]
        m = Image.new("L", base.size, 0); d = ImageDraw.Draw(m)
        if kind != "eyes":
            d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=255)
        else:
            d.rounded_rectangle(tuple(sp["brows"]), radius=30, fill=255)
        if kind == "face":
            bx0, by0, bx1, by1 = sp["brows"]
            d.rounded_rectangle((bx0, by0, bx1, by1), radius=30, fill=255)
            d.ellipse((cx - rx * 1.3, cy - ry * 1.3, cx + rx * 1.3, cy + ry * 1.3), fill=255)
        m = m.filter(ImageFilter.GaussianBlur(7 if kind == "mouth" else 12))
        mc = m.crop((x0, y0, x0 + C, y0 + C))
        neg = NEGATIVE.replace("open mouth, teeth, ", "") + ", " + eneg
        for s in seeds:
            p = od / f"{name}_s{s}.png"
            if p.exists(): continue
            img = pipe(mood_prompt(cid, new), negative_prompt=neg, image=crop, mask_image=mc, strength=strength,
                       width=C, height=C, num_inference_steps=30, guidance_scale=6.0,
                       generator=torch.Generator("cpu").manual_seed(s)).images[0]
            full = base.copy(); full.paste(Image.composite(img, crop, mc), (x0, y0))
            full.save(p); print("saved", cid, name, s, flush=True)

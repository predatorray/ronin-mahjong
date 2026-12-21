"""Build web assets: public/characters/<cid>/{neutral,happy,wink,sad,surprised,smug,blink,half}.webp (face crops,
transparent bg) + bust.webp. usage: export.py FINAL.json PUBLIC_DIR
FINAL[cid] = {"frames": {name: png}, "face": [cx, cy, side], "erase": [[x0,y0,x1,y1],...]}"""
import os, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.expanduser(os.environ.get("TAOTAO_SKILL", "~/.claude/skills/taotao-chan")) + "/scripts"); import common  # noqa
from rembg import new_session, remove
spec = json.load(open(sys.argv[1])); pub = Path(sys.argv[2])
sess = new_session("isnet-anime")
for cid, sp in spec.items():
    if len(sys.argv) > 3 and cid not in sys.argv[3:]: continue
    fr = {k: Image.open(v).convert("RGB") for k, v in sp["frames"].items()}
    a = np.array(remove(fr["neutral"], session=sess, only_mask=True)).astype(np.float32)
    core = a > 110
    lab, n = ndimage.label(core)
    keep = lab == (np.argmax(ndimage.sum(core, lab, range(1, n + 1))) + 1)
    keep = ndimage.binary_dilation(ndimage.binary_fill_holes(keep), iterations=3)
    a = np.where(keep, a, 0)
    for x0, y0, x1, y1 in sp.get("erase", []): a[y0:y1, x0:x1] = 0
    a[a < 60] = 0
    alpha = Image.fromarray(np.where(a > 128, 255, a * 2).clip(0, 255).astype(np.uint8))
    od = pub / cid; od.mkdir(parents=True, exist_ok=True)
    cx, cy, side = sp["face"]
    box = (cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2)
    for name, img in fr.items():
        rgba = img.convert("RGBA"); rgba.putalpha(alpha)
        rgba.crop(box).resize((256, 256), Image.LANCZOS).save(od / f"{name}.webp", "WEBP", quality=86, method=6)
    rgba = fr[sp.get("bust", "happy")].convert("RGBA"); rgba.putalpha(alpha)
    bb = alpha.getbbox(); bb = (bb[0], bb[1], bb[2], img.height)
    b = rgba.crop(bb); h = 760; b = b.resize((round(b.width * h / b.height), h), Image.LANCZOS)
    b.save(od / "bust.webp", "WEBP", quality=84, method=6)
    prev = Image.new("RGB", img.size, (30, 40, 60)); prev.paste(fr["neutral"], (0, 0), alpha)
    prev.resize((img.width // 3, img.height // 3)).save(Path(sys.argv[1]).parent / f"_cut_{cid}.png")
    print(cid, "ok", flush=True)

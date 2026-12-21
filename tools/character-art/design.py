"""Stage 1: design a reference voice per character. usage: design.py OUT [--chars ..] [--seeds 1 2 3]"""
import os, argparse, json, sys
from pathlib import Path
sys.path.insert(0, os.path.expanduser(os.environ.get("TAOTAO_SKILL", "~/.claude/skills/taotao-chan")) + "/scripts"); sys.path.insert(0, os.path.expanduser(os.environ.get("TAOTAO_SKILL", "~/.claude/skills/taotao-chan")) + "/scripts/tts")
import common  # noqa
import numpy as np, soundfile as sf
from tts_core import pitch, trim
V = json.load(open(Path(__file__).parent / "voices.json"))
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--chars", nargs="+", default=list(V)); ap.add_argument("--seeds", nargs="+", type=int, default=[1, 2, 3])
a = ap.parse_args()
import mlx.core as mx
from mlx_audio.tts.utils import load_model
out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
m = load_model(common.MODELS["voice_design"])
paths = []
for c in a.chars:
    for s in a.seeds:
        p = out / f"{c}_seed{s}.wav"
        if not p.exists():
            mx.random.seed(s)
            res = list(m.generate(text=V[c]["ref"], instruct=V[c]["instruct"] + " Speaks natural, fluent Japanese.", lang_code="japanese"))
            sf.write(p, trim(np.concatenate([np.array(r.audio) for r in res]), m.sample_rate), m.sample_rate)
        paths.append((c, p))
del m
from mlx_audio.stt.utils import load_model as stt_load
stt = stt_load(common.MODELS["asr"])
if getattr(stt, "_processor", None) is None:
    from transformers import WhisperProcessor
    stt._processor = WhisperProcessor.from_pretrained(common.MODELS["asr_processor"])
for c, p in paths:
    med, lo, hi = pitch(p); dur = sf.info(p).duration
    print(f"{p.name}: {dur:.1f}s F0 {med:.0f} ({lo:.0f}-{hi:.0f})  {stt.generate(str(p), language='ja').text.strip()}", flush=True)

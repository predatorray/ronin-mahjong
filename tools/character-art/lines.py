"""Stage 2: clone each character's reference and voice her lines with Whisper QC.
usage: lines.py REFDIR OUT --pick sakura=2 yuki=1 ... [--takes 3]"""
import os, argparse, difflib, json, re, sys
from pathlib import Path
sys.path.insert(0, os.path.expanduser(os.environ.get("TAOTAO_SKILL", "~/.claude/skills/taotao-chan")) + "/scripts"); sys.path.insert(0, os.path.expanduser(os.environ.get("TAOTAO_SKILL", "~/.claude/skills/taotao-chan")) + "/scripts/tts")
import common  # noqa
import numpy as np, soundfile as sf
from tts_core import trim
V = json.load(open(Path(__file__).parent / "voices.json"))
ap = argparse.ArgumentParser(); ap.add_argument("refdir"); ap.add_argument("out"); ap.add_argument("--pick", nargs="+", required=True)
ap.add_argument("--takes", type=int, default=3); ap.add_argument("--only", nargs="*", default=[], help="char:line to redo")
a = ap.parse_args()
pick = dict(x.split("=") for x in a.pick)
def norm(s):
    s = "".join(chr(ord(ch) + 0x60) if "ぁ" <= ch <= "ゖ" else ch for ch in s)
    return re.sub(r"[^\wー]", "", s).replace("ー", "")
import mlx.core as mx
from mlx_audio.tts.utils import load_model
from mlx_audio.stt.utils import load_model as stt_load
m = load_model(common.MODELS["tts"]); sr = m.sample_rate
stt = stt_load(common.MODELS["asr"])
if getattr(stt, "_processor", None) is None:
    from transformers import WhisperProcessor
    stt._processor = WhisperProcessor.from_pretrained(common.MODELS["asr_processor"])
report = {}
for c, seed in pick.items():
    ref = Path(a.refdir) / f"{c}_seed{seed}.wav"
    od = Path(a.out) / c; od.mkdir(parents=True, exist_ok=True)
    for k, text in V[c]["lines"].items():
        if a.only and f"{c}:{k}" not in a.only and c not in a.only: continue
        best = None
        for t in range(a.takes):
            mx.random.seed(100 * t + 7)
            res = list(m.generate(text=text, ref_audio=str(ref), ref_text=V[c]["ref"], lang_code="japanese", split_pattern=""))
            audio = trim(np.concatenate([np.array(r.audio) for r in res]), sr)
            tmp = od / f"_{k}.wav"; sf.write(tmp, audio, sr)
            hyp = stt.generate(str(tmp), language="ja").text.strip()
            score = difflib.SequenceMatcher(None, norm(text), norm(hyp)).ratio()
            dur = len(audio) / sr
            if dur > 1.0 + 0.35 * len(norm(text)): score -= 0.5   # runaway generation
            print(f"{c}:{k} take{t} {dur:.2f}s score={score:.2f} {hyp}", flush=True)
            if best is None or score > best[0]: best = (score, audio, hyp, dur)
            if score >= 0.95: break
        tmp.unlink(missing_ok=True)
        audio = best[1] / max(1e-6, np.abs(best[1]).max()) * 0.89
        sf.write(od / f"{k}.wav", audio, sr)
        report[f"{c}:{k}"] = dict(text=text, hyp=best[2], score=round(best[0], 2), dur=round(best[3], 2))
json.dump(report, open(Path(a.out) / f"report_{'_'.join(pick)}.json", "w"), ensure_ascii=False, indent=1)

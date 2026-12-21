# Character art and voices

How the eight characters in `public/characters/` were made. These are offline scripts and are not part
of the build. They run on an Apple-silicon Mac using the runtime of the `taotao-chan` Claude Code skill
(set `TAOTAO_SKILL` if it isn't at `~/.claude/skills/taotao-chan`):

* `venv-imagegen`: Animagine XL 4.0 (SDXL) for drawing and inpainting, plus rembg `isnet-anime` cutouts.
* `venv`: Qwen3-TTS (mlx-audio) for voices, plus Whisper to check each take.

## Portraits

| Step | Command | Output |
|------|---------|--------|
| Draw 3 seeds per character (prompts in `chars.py`, 896×1152) | `gen.py raw2 --seeds 11 22 33` | `raw2/<id>_seed<N>.png` |
| Inpaint expressions around the face (`spec.json`: mouth ellipse and eye box per character) | `expr.py spec.json frames` | `frames/<id>/<expr>_s<N>.png` |
| Cut out, crop faces, write the web files (`final.json`: chosen frame per expression and face crop) | `export.py final.json ../../public/characters` | `<id>/{neutral,happy,half,surprised,smug,sad,wink,blink}.webp`, `bust.webp` |

All eight portraits use seed 33. Expressions only change a masked area of the face, so every frame of
a character lines up exactly.
* Mouths: `half` (talking), `open` (happy), `surprised` and `smug` are reliable with one seed.
* Sad: repaints the eye area and mouth. Mei uses a mouth-only frown (`sadm`), because repainting the eye area damaged her glasses.
* Closed eyes: the inpaint works for some characters only, so check every take.
  * Sakura, Yuki and Kaede have true blink frames.
  * Hana's take gave a wink.
  * The others fall back to the neutral frame (no idle blink) and the happy frame (as the wink).

## Voices (Japanese)

| Step | Command |
|------|---------|
| Design 3 candidate voices per character from a text description (`voices.json`: `instruct`, `ref`) | `design.py refs` |
| Clone the chosen voice for every line, keeping the best Whisper-checked take | `lines.py refs out --pick sakura=3 yuki=2 rin=2 akane=2 mei=1 hana=2 kaede=2 aoi=2 --takes 6` |
| Encode for the web | `afconvert -f m4af -d aac -b 64000 -c 1 out/<id>/<line>.wav ../../public/characters/<id>/voice/<line>.m4a` |

Short calls (ポン, チー) need several takes: Whisper often mishears a lone syllable, so listen to any
take that scores low. The text shown in the game (`src/ui/avatars/characters.ts`, `voice`) should match
what the clip says.

The art and voices are AI-generated originals.

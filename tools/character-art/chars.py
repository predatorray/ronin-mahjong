"""Animagine XL 4.0 prompts for the 8 Ronin Mahjong characters (taotao-chan / wantang recipe)."""
COMMON_HEAD = "1girl, solo, original, upper body, portrait, straight-on, facing viewer, looking at viewer, "
COMMON_TAIL = ", white background, simple background, safe, masterpiece, high score, great score, absurdres"
NEGATIVE = (
    "close-up, from above, nsfw, sensitive, cleavage, bare shoulders, head out of frame, cropped, "
    "lowres, bad anatomy, bad hands, hands, text, error, worst quality, low quality, low score, bad score, "
    "average score, signature, watermark, username, blurry, open mouth, teeth, profile, from side, multiple views, weapon"
)
CHARS = {
    "sakura": "smile, closed mouth, blush, pink hair, long hair, magenta eyes, red kimono, floral print, cherry blossom hair ornament, kanzashi, cheerful",
    "yuki": "light smile, closed mouth, white hair, long hair, hime cut, blunt bangs, blue eyes, blue kimono, white obi, snowflake hair ornament, calm, elegant",
    "rin": "confident smile, closed mouth, black hair, high ponytail, red eyes, white headband, hachimaki, dark blue haori, white kimono, japanese clothes, samurai, cool",
    "akane": "smile, closed mouth, blush, red hair, twintails, orange eyes, idol, idol clothes, pink and white dress, frills, star hair ornament, energetic",
    "mei": "smirk, closed mouth, purple hair, bob cut, purple eyes, glasses, purple china dress, gold trim, high collar, smart",
    "hana": "smile, closed mouth, blush, blonde hair, side ponytail, green eyes, waitress, white blouse, pink ribbon, hair ribbon, frilled apron, cute",
    "kaede": "smile, closed mouth, orange hair, long hair, wavy hair, fox ears, fox girl, yellow eyes, miko, white kimono, red hakama, mischievous",
    "aoi": "light smile, closed mouth, aqua hair, short hair, teal eyes, hairclip, sailor collar, navy blue serafuku, white neckerchief, relaxed",
}
def prompt(cid): return COMMON_HEAD + CHARS[cid] + COMMON_TAIL

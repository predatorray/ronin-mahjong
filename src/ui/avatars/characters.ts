export type Expression = 'neutral' | 'happy' | 'wink' | 'sad' | 'surprised' | 'smug';
export type LineKey = 'riichi' | 'ron' | 'tsumo' | 'pon' | 'chi' | 'kan' | 'win' | 'lose';

export interface Character {
  id: string;
  name: string;
  /** short tagline shown in the picker */
  title: string;
  personality: string;
  /** portrait background gradient */
  bg: [string, string];
  /** accent colour for the call cut-in banner */
  accent: string;
  /** speech-bubble text */
  lines: Record<LineKey, string>;
  /** what the voice clip says (public/characters/<id>/voice/<key>.m4a) */
  voice: Record<LineKey, string>;
}

export const CHARACTERS: Character[] = [
  {
    id: 'sakura',
    name: 'Sakura',
    title: 'Blossom of the East',
    personality: 'cheerful and optimistic, loves bright flashy hands',
    bg: ['#ffe0ea', '#f58fb0'],
    accent: '#e8457a',
    lines: { riichi: 'Riichi! Here I go~', ron: 'Ron! Thank you~', tsumo: 'Tsumo! Full bloom!', pon: 'Pon!', chi: 'Chi!', kan: 'Kan!', win: 'Yay, I won!', lose: "Mou... I won't lose next time!" },
    voice: { riichi: 'リーチ！いっくよー！', ron: 'ロン！ありがとー！', tsumo: 'ツモ！満開だよ！', pon: 'ポン！', chi: 'チー！', kan: 'カン！', win: 'やったー！勝っちゃった！', lose: 'うぅ…次は負けないもん！' },
  },
  {
    id: 'yuki',
    name: 'Yuki',
    title: 'Snow Princess',
    personality: 'calm, cool and calculating; rarely deals in',
    bg: ['#e8f0ff', '#8fb3ef'],
    accent: '#3f7fd1',
    lines: { riichi: 'Riichi.', ron: 'Ron. As calculated.', tsumo: 'Tsumo.', pon: 'Pon.', chi: 'Chi.', kan: 'Kan.', win: 'A natural result.', lose: "Hmph. I'll remember this." },
    voice: { riichi: 'リーチ。', ron: 'ロン。計算通りね。', tsumo: 'ツモ。', pon: 'ポン。', chi: 'チー。', kan: 'カン。', win: '当然の結果よ。', lose: '…ふん。覚えておくわ。' },
  },
  {
    id: 'rin',
    name: 'Rin',
    title: 'The Wandering Ronin',
    personality: 'bold, direct and aggressive; pushes every hand like a duel',
    bg: ['#efe4d4', '#a3876a'],
    accent: '#b3262e',
    lines: { riichi: 'Riichi! En garde!', ron: 'Ron! One clean cut!', tsumo: 'Tsumo! By my own hand.', pon: 'Pon!', chi: 'Chi!', kan: 'Kan!', win: 'This duel is mine.', lose: 'My training was lacking.' },
    voice: { riichi: 'リーチ！いざ、勝負！', ron: 'ロン！一刀両断！', tsumo: 'ツモ！この手で掴んだ！', pon: 'ポン！', chi: 'チー！', kan: 'カン！', win: 'この勝負、私の勝ちだ。', lose: 'くっ…修行が足りぬか。' },
  },
  {
    id: 'akane',
    name: 'Akane',
    title: 'Idol on Stage',
    personality: 'energetic showoff who loves riichi and big scores',
    bg: ['#fff0b0', '#ff8fb1'],
    accent: '#ff3d7f',
    lines: { riichi: 'Riichi☆ Watch me shine!', ron: 'Ron! Encore!', tsumo: 'Tsumo☆ Yay!', pon: 'Pon pon!', chi: 'Chi!', kan: 'Kan!', win: 'Thank you, everyone!', lose: 'The show goes on!' },
    voice: { riichi: 'リーチ！キラッと見ててね！', ron: 'ロン！アンコール！', tsumo: 'ツモ！やったね！', pon: 'ポンポン！', chi: 'チー！', kan: 'カン！', win: 'みんな、ありがとー！', lose: 'ショーはまだまだ続くよ！' },
  },
  {
    id: 'mei',
    name: 'Mei',
    title: 'The Strategist',
    personality: 'sly and analytical; reads discards and loves traps',
    bg: ['#efe6ff', '#a98ad8'],
    accent: '#6b35a8',
    lines: { riichi: 'Riichi. Can you read me?', ron: 'Ron. You fell for it.', tsumo: 'Tsumo. Q.E.D.', pon: 'Pon.', chi: 'Chi.', kan: 'Kan.', win: 'All according to plan.', lose: 'Interesting data.' },
    voice: { riichi: 'リーチ。読めるかしら？', ron: 'ロン。引っかかったわね。', tsumo: 'ツモ。証明終了。', pon: 'ポン。', chi: 'チー。', kan: 'カン。', win: 'すべて計画通り。', lose: '…興味深いデータね。' },
  },
  {
    id: 'hana',
    name: 'Hana',
    title: 'Café Sweetheart',
    personality: 'playful and flirty; likes cute open hands and quick wins',
    bg: ['#fff6d8', '#ffc38a'],
    accent: '#f06a8a',
    lines: { riichi: 'Riichi~ cheer for me ♡', ron: 'Ron~ sorry? ♡', tsumo: 'Tsumo~ yay!', pon: 'Pon~', chi: 'Chi~', kan: 'Kan~', win: 'Treats are on me ♡', lose: 'Aww, so close~' },
    voice: { riichi: 'リーチ！応援してね！', ron: 'ロン！ごめんね？', tsumo: 'ツモ！やったぁ！', pon: 'ポン！', chi: 'チー！', kan: 'カン！', win: '今日は私のおごりね！', lose: 'あーん、惜しかったぁ！' },
  },
  {
    id: 'kaede',
    name: 'Kaede',
    title: 'Shrine Fox',
    personality: 'mischievous trickster spirit; loves surprising yaku',
    bg: ['#ffe8d0', '#f0915a'],
    accent: '#d0213a',
    lines: { riichi: 'Riichi~ fufu.', ron: 'Ron! Tricked you~', tsumo: 'Tsumo! The gods smile.', pon: 'Pon!', chi: 'Chi!', kan: 'Kan!', win: 'Offerings accepted~', lose: 'Kon... unlucky.' },
    voice: { riichi: 'リーチ。ふふっ。', ron: 'ロン！化かされたね！', tsumo: 'ツモ！神様が微笑んだよ！', pon: 'ポン！', chi: 'チー！', kan: 'カン！', win: 'お供え物、いただきまーす！', lose: 'こーん…ついてないなぁ。' },
  },
  {
    id: 'aoi',
    name: 'Aoi',
    title: 'Sea Breeze',
    personality: 'laid-back and easygoing; plays fast and steady',
    bg: ['#d8f6f3', '#6cc7d6'],
    accent: '#1f8a9c',
    lines: { riichi: 'Riichi, I guess.', ron: 'Ron~ nice.', tsumo: 'Tsumo. Take it easy.', pon: 'Pon.', chi: 'Chi.', kan: 'Kan.', win: 'Smooth sailing.', lose: 'Eh, whatever.' },
    voice: { riichi: 'リーチ…かな。', ron: 'ロン。いいね。', tsumo: 'ツモ。のんびりいこ。', pon: 'ポン。', chi: 'チー。', kan: 'カン。', win: '順風満帆、だね。', lose: 'ま、いっか。' },
  },
];

export const DEFAULT_AVATAR = 'sakura';

export function characterById(id: string | undefined): Character {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

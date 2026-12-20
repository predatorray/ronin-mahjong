export type HairStyle = 'long' | 'hime' | 'ponytail' | 'twintails' | 'bob' | 'sidetail' | 'short' | 'wavy';
export type Outfit = 'kimono' | 'ronin' | 'idol' | 'qipao' | 'offshoulder' | 'miko' | 'sailor' | 'yukata';
export type Accessory = 'kanzashi' | 'snowflake' | 'hachimaki' | 'star' | 'glasses' | 'ribbon' | 'foxears' | 'clip';
export type Expression = 'neutral' | 'happy' | 'wink' | 'sad' | 'surprised' | 'smug';

export interface Character {
  id: string;
  name: string;
  /** short tagline shown in the picker */
  title: string;
  personality: string;
  hair: string;
  hairShade: string;
  eyes: string;
  skin: string;
  style: HairStyle;
  outfit: Outfit;
  outfitColor: string;
  outfitAccent: string;
  accessories: Accessory[];
  bg: [string, string];
  lines: {
    riichi: string;
    ron: string;
    tsumo: string;
    pon: string;
    chi: string;
    kan: string;
    win: string;
    lose: string;
  };
}

export const CHARACTERS: Character[] = [
  {
    id: 'sakura',
    name: 'Sakura',
    title: 'Blossom of the East',
    personality: 'cheerful and optimistic, loves bright flashy hands',
    hair: '#f4a7c4',
    hairShade: '#d77fa3',
    eyes: '#d2386e',
    skin: '#ffe3d6',
    style: 'long',
    outfit: 'kimono',
    outfitColor: '#c8243c',
    outfitAccent: '#ffd6e2',
    accessories: ['kanzashi'],
    bg: ['#ffd1df', '#f58fb0'],
    lines: { riichi: 'Riichi~ ♪', ron: 'Ron! Thank you~', tsumo: 'Tsumo! Blooming!', pon: 'Pon!', chi: 'Chi!', kan: 'Kan!', win: 'Yay, I won!', lose: 'Mou... next time!' },
  },
  {
    id: 'yuki',
    name: 'Yuki',
    title: 'Snow Princess',
    personality: 'calm, cool and calculating; rarely deals in',
    hair: '#e8eef7',
    hairShade: '#aab8d0',
    eyes: '#3f7fd1',
    skin: '#fff0e8',
    style: 'hime',
    outfit: 'yukata',
    outfitColor: '#2f5aa8',
    outfitAccent: '#dfe9ff',
    accessories: ['snowflake'],
    bg: ['#dbe8ff', '#8fb3ef'],
    lines: { riichi: 'Riichi.', ron: 'Ron. As calculated.', tsumo: 'Tsumo.', pon: 'Pon.', chi: 'Chi.', kan: 'Kan.', win: 'A clean victory.', lose: 'Hmph. Noted.' },
  },
  {
    id: 'rin',
    name: 'Rin',
    title: 'The Wandering Ronin',
    personality: 'bold, direct and aggressive; pushes every hand like a duel',
    hair: '#26232e',
    hairShade: '#4b4560',
    eyes: '#b3262e',
    skin: '#f9dcc8',
    style: 'ponytail',
    outfit: 'ronin',
    outfitColor: '#2a2f4a',
    outfitAccent: '#e8e2d0',
    accessories: ['hachimaki'],
    bg: ['#e3d6c4', '#a3876a'],
    lines: { riichi: 'Riichi! Draw your blade!', ron: 'Ron! One strike.', tsumo: 'Tsumo! By my own hand.', pon: 'Pon!', chi: 'Chi!', kan: 'Kan!', win: 'The duel is mine.', lose: 'I will train harder.' },
  },
  {
    id: 'akane',
    name: 'Akane',
    title: 'Idol on Stage',
    personality: 'energetic showoff who loves riichi and big scores',
    hair: '#e4463b',
    hairShade: '#b02b2a',
    eyes: '#f0a020',
    skin: '#ffe6d8',
    style: 'twintails',
    outfit: 'idol',
    outfitColor: '#ff5d8f',
    outfitAccent: '#ffffff',
    accessories: ['star'],
    bg: ['#ffe28a', '#ff8fb1'],
    lines: { riichi: 'Riichi☆ Watch me shine!', ron: 'Ron! Encore!', tsumo: 'Tsumo☆!', pon: 'Pon pon!', chi: 'Chi~!', kan: 'Kan!', win: 'Thank you, everyone!', lose: 'The show must go on!' },
  },
  {
    id: 'mei',
    name: 'Mei',
    title: 'The Strategist',
    personality: 'sly and analytical; reads discards and loves traps',
    hair: '#7a4fb8',
    hairShade: '#563488',
    eyes: '#8a3fc4',
    skin: '#ffe9dc',
    style: 'bob',
    outfit: 'qipao',
    outfitColor: '#5b2a86',
    outfitAccent: '#f0c75e',
    accessories: ['glasses'],
    bg: ['#e9dcff', '#a98ad8'],
    lines: { riichi: 'Riichi. Can you read me?', ron: 'Ron. You fell for it.', tsumo: 'Tsumo. Q.E.D.', pon: 'Pon.', chi: 'Chi.', kan: 'Kan.', win: 'Exactly as planned.', lose: 'Interesting data.' },
  },
  {
    id: 'hana',
    name: 'Hana',
    title: 'Café Sweetheart',
    personality: 'playful and flirty; likes cute open hands and quick wins',
    hair: '#f3d27a',
    hairShade: '#d6aa45',
    eyes: '#3aa36b',
    skin: '#ffe8da',
    style: 'sidetail',
    outfit: 'offshoulder',
    outfitColor: '#f6efe2',
    outfitAccent: '#ff8fa3',
    accessories: ['ribbon'],
    bg: ['#fff1c9', '#ffc38a'],
    lines: { riichi: 'Riichi~ wish me luck ♡', ron: 'Ron~ sorry not sorry ♡', tsumo: 'Tsumo~!', pon: 'Pon~', chi: 'Chi~', kan: 'Kan~', win: 'Treats are on me ♡', lose: 'Aww, so close~' },
  },
  {
    id: 'kaede',
    name: 'Kaede',
    title: 'Shrine Fox',
    personality: 'mischievous trickster spirit; loves surprising yaku',
    hair: '#e9823a',
    hairShade: '#bb5a1c',
    eyes: '#e0b020',
    skin: '#fff0e4',
    style: 'wavy',
    outfit: 'miko',
    outfitColor: '#ffffff',
    outfitAccent: '#d0213a',
    accessories: ['foxears'],
    bg: ['#ffe0c2', '#f0915a'],
    lines: { riichi: 'Riichi~ fufu.', ron: 'Ron! Tricked you~', tsumo: 'Tsumo! The gods smile.', pon: 'Pon!', chi: 'Chi!', kan: 'Kan!', win: 'Offerings accepted~', lose: 'Kon... unlucky.' },
  },
  {
    id: 'aoi',
    name: 'Aoi',
    title: 'Sea Breeze',
    personality: 'laid-back and easygoing; plays fast and steady',
    hair: '#2fb3b0',
    hairShade: '#1d807e',
    eyes: '#1f8a9c',
    skin: '#ffe5d4',
    style: 'short',
    outfit: 'sailor',
    outfitColor: '#24345e',
    outfitAccent: '#ffffff',
    accessories: ['clip'],
    bg: ['#c9f2ef', '#6cc7d6'],
    lines: { riichi: 'Riichi, I guess.', ron: 'Ron~ nice.', tsumo: 'Tsumo. Chill.', pon: 'Pon.', chi: 'Chi.', kan: 'Kan.', win: 'Smooth sailing.', lose: "Eh, it's fine." },
  },
];

export const DEFAULT_AVATAR = 'sakura';

export function characterById(id: string | undefined): Character {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

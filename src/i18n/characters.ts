import type { Character } from '../ui/avatars/characters';
import type { Lang } from './index';

type CharacterText = Pick<Character, 'name' | 'title' | 'lines'>;

const JA: Record<string, CharacterText> = {
  sakura: {
    name: 'サクラ',
    title: '東の桜',
    lines: { riichi: 'リーチ〜♪', ron: 'ロン！ありがと〜', tsumo: 'ツモ！満開だよ！', pon: 'ポン！', chi: 'チー！', kan: 'カン！', win: 'やったー、勝ったよ！', lose: 'もう…次こそは！' },
  },
  yuki: {
    name: 'ユキ',
    title: '雪の姫君',
    lines: { riichi: 'リーチ。', ron: 'ロン。計算通り。', tsumo: 'ツモ。', pon: 'ポン。', chi: 'チー。', kan: 'カン。', win: '完璧な勝利ね。', lose: 'ふん。覚えておくわ。' },
  },
  rin: {
    name: 'リン',
    title: 'さすらいの浪人',
    lines: { riichi: 'リーチ！抜刀せよ！', ron: 'ロン！一太刀。', tsumo: 'ツモ！己の手で。', pon: 'ポン！', chi: 'チー！', kan: 'カン！', win: 'この勝負、もらった。', lose: 'もっと修行せねば。' },
  },
  akane: {
    name: 'アカネ',
    title: 'ステージのアイドル',
    lines: { riichi: 'リーチ☆ 輝いちゃう！', ron: 'ロン！アンコール！', tsumo: 'ツモ☆！', pon: 'ポンポン！', chi: 'チー〜！', kan: 'カン！', win: 'みんな、ありがとー！', lose: 'ショーは続くよ！' },
  },
  mei: {
    name: 'メイ',
    title: '軍師',
    lines: { riichi: 'リーチ。読めるかしら？', ron: 'ロン。罠にかかったわね。', tsumo: 'ツモ。証明終了。', pon: 'ポン。', chi: 'チー。', kan: 'カン。', win: 'すべて計画通り。', lose: '興味深いデータね。' },
  },
  hana: {
    name: 'ハナ',
    title: 'カフェの看板娘',
    lines: { riichi: 'リーチ〜 応援してね♡', ron: 'ロン〜 ごめんね♡', tsumo: 'ツモ〜！', pon: 'ポン〜', chi: 'チー〜', kan: 'カン〜', win: 'おごってあげる♡', lose: 'あとちょっとだったのに〜' },
  },
  kaede: {
    name: 'カエデ',
    title: '社の狐',
    lines: { riichi: 'リーチ〜 ふふっ。', ron: 'ロン！化かされたね〜', tsumo: 'ツモ！神様が微笑んだ。', pon: 'ポン！', chi: 'チー！', kan: 'カン！', win: 'お供え、いただきます〜', lose: 'コン…ついてないなぁ。' },
  },
  aoi: {
    name: 'アオイ',
    title: '潮風',
    lines: { riichi: 'リーチ、かな。', ron: 'ロン〜 いいね。', tsumo: 'ツモ。のんびりと。', pon: 'ポン。', chi: 'チー。', kan: 'カン。', win: '順風満帆。', lose: 'ま、いっか。' },
  },
};

const ZH: Record<string, CharacterText> = {
  sakura: {
    name: '小樱',
    title: '东方之樱',
    lines: { riichi: '立直～♪', ron: '荣和！谢谢啦～', tsumo: '自摸！盛开啦！', pon: '碰！', chi: '吃！', kan: '杠！', win: '耶，我赢啦！', lose: '哼…下次一定！' },
  },
  yuki: {
    name: '雪',
    title: '雪之公主',
    lines: { riichi: '立直。', ron: '荣和。不出所料。', tsumo: '自摸。', pon: '碰。', chi: '吃。', kan: '杠。', win: '干净利落的胜利。', lose: '哼，记住了。' },
  },
  rin: {
    name: '凛',
    title: '流浪的浪人',
    lines: { riichi: '立直！拔刀吧！', ron: '荣和！一刀两断。', tsumo: '自摸！凭我自己。', pon: '碰！', chi: '吃！', kan: '杠！', win: '这场对决，我赢了。', lose: '还需继续修行。' },
  },
  akane: {
    name: '茜',
    title: '舞台偶像',
    lines: { riichi: '立直☆ 看我闪耀！', ron: '荣和！安可！', tsumo: '自摸☆！', pon: '碰碰！', chi: '吃～！', kan: '杠！', win: '谢谢大家！', lose: '演出还要继续！' },
  },
  mei: {
    name: '美',
    title: '军师',
    lines: { riichi: '立直。你看得穿吗？', ron: '荣和。你中计了。', tsumo: '自摸。证毕。', pon: '碰。', chi: '吃。', kan: '杠。', win: '一切尽在掌握。', lose: '有意思的数据。' },
  },
  hana: {
    name: '花',
    title: '咖啡店招牌娘',
    lines: { riichi: '立直～ 要为我加油哦♡', ron: '荣和～ 抱歉啦♡', tsumo: '自摸～！', pon: '碰～', chi: '吃～', kan: '杠～', win: '我请客哦♡', lose: '哎呀，就差一点～' },
  },
  kaede: {
    name: '枫',
    title: '神社之狐',
    lines: { riichi: '立直～ 呵呵。', ron: '荣和！被骗了吧～', tsumo: '自摸！神明保佑。', pon: '碰！', chi: '吃！', kan: '杠！', win: '供品我收下啦～', lose: '呜…运气不好。' },
  },
  aoi: {
    name: '葵',
    title: '海风',
    lines: { riichi: '立直吧。', ron: '荣和～ 不错。', tsumo: '自摸。悠哉悠哉。', pon: '碰。', chi: '吃。', kan: '杠。', win: '一帆风顺。', lose: '嘛，算了。' },
  },
};

/** Character name, title and lines in the given language (English comes from the character itself). */
export function localizeCharacter(c: Character, lang: Lang): Character {
  const t = TEXTS[lang]?.[c.id];
  return t ? { ...c, ...t } : c;
}

const ZH_HANT: Record<string, CharacterText> = {
  sakura: {
    name: '小櫻',
    title: '東方之櫻',
    lines: { riichi: '立直～♪', ron: '榮和！謝謝啦～', tsumo: '自摸！盛開啦！', pon: '碰！', chi: '吃！', kan: '槓！', win: '耶，我贏啦！', lose: '哼…下次一定！' },
  },
  yuki: {
    name: '雪',
    title: '雪之公主',
    lines: { riichi: '立直。', ron: '榮和。不出所料。', tsumo: '自摸。', pon: '碰。', chi: '吃。', kan: '槓。', win: '乾淨利落的勝利。', lose: '哼，記住了。' },
  },
  rin: {
    name: '凜',
    title: '流浪的浪人',
    lines: { riichi: '立直！拔刀吧！', ron: '榮和！一刀兩斷。', tsumo: '自摸！憑我自己。', pon: '碰！', chi: '吃！', kan: '槓！', win: '這場對決，我贏了。', lose: '還需繼續修行。' },
  },
  akane: {
    name: '茜',
    title: '舞台偶像',
    lines: { riichi: '立直☆ 看我閃耀！', ron: '榮和！安可！', tsumo: '自摸☆！', pon: '碰碰！', chi: '吃～！', kan: '槓！', win: '謝謝大家！', lose: '演出還要繼續！' },
  },
  mei: {
    name: '美',
    title: '軍師',
    lines: { riichi: '立直。你看得穿嗎？', ron: '榮和。你中計了。', tsumo: '自摸。證畢。', pon: '碰。', chi: '吃。', kan: '槓。', win: '一切盡在掌握。', lose: '有意思的數據。' },
  },
  hana: {
    name: '花',
    title: '咖啡店招牌娘',
    lines: { riichi: '立直～ 要為我加油哦♡', ron: '榮和～ 抱歉啦♡', tsumo: '自摸～！', pon: '碰～', chi: '吃～', kan: '槓～', win: '我請客哦♡', lose: '哎呀，就差一點～' },
  },
  kaede: {
    name: '楓',
    title: '神社之狐',
    lines: { riichi: '立直～ 呵呵。', ron: '榮和！被騙了吧～', tsumo: '自摸！神明保佑。', pon: '碰！', chi: '吃！', kan: '槓！', win: '供品我收下啦～', lose: '嗚…運氣不好。' },
  },
  aoi: {
    name: '葵',
    title: '海風',
    lines: { riichi: '立直吧。', ron: '榮和～ 不錯。', tsumo: '自摸。悠哉悠哉。', pon: '碰。', chi: '吃。', kan: '槓。', win: '一帆風順。', lose: '嘛，算了。' },
  },
};

export const CHARACTER_TEXT = { ja: JA, zh: ZH, 'zh-Hant': ZH_HANT };

const TEXTS: Partial<Record<Lang, Record<string, CharacterText>>> = { ja: JA, zh: ZH, 'zh-Hant': ZH_HANT };

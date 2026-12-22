# Rules

Defaults follow the common online ruleset (Tenhou / Mahjong Soul ranked style). Items marked ⚙ can be
changed in the lobby (`RuleConfig` in `src/engine/rules.ts`).

## Game

* Four players, 136 tiles, three red fives ⚙ (one each of 5m/5p/5s).
* Hanchan (East + South) ⚙ or East-only. Players start with 25,000 points; the target is 30,000.
* If nobody has 30,000 after South 4, the game goes into the West round, which is sudden death. West 4
  is the hard limit.
* A player below zero ends the game ⚙ (bust).
* Agari-yame ⚙: in the last hand, a dealer in first place with at least 30,000 ends the game by
  winning or being tenpai.
* Final score = (points − 30,000) / 1000 + uma (+15 / +5 / −5 / −15) + oka (+20 to first place).
  Riichi sticks left on the table go to first place. Ties break by starting seat order.

## Turns and calls

* Chi only from the player on your left. Pon and kan from anyone. Ron beats pon/kan, which beats chi.
* Swap-calling (kuikae) is forbidden: right after a call you may not discard the called tile, or the
  tile at the other end of the chi sequence.
* No calls on the last discard of the hand (houtei), except ron.
* At most four kans. A closed kan flips its dora immediately. An open or added kan flips it after
  that player's next discard.
* Robbing a kan (chankan) applies to added kans. Kokushi musou may also rob a closed kan.
* Double ron ⚙: both players win. Honba and riichi sticks go to the winner closest to the
  discarder's right.
* Triple ron ⚙ is an abortive draw.

## Riichi

* Requires a closed hand, at least 1,000 points and at least 4 tiles left in the wall.
* A riichi declared on the first discard, before any call, is a double riichi.
* The stick is placed only if the declaration discard is not ronned.
* Ippatsu lasts until the player's next discard and is broken by any call, including a closed kan.
* After riichi you must discard what you draw. A closed kan is allowed only with the drawn tile and
  only if it does not change your waits.
* Ura dora (and kan ura) count only for riichi winners.
* The table frames tiles worth bonus han: gold for dora, red for red fives, gold with a red glow for a
  red five that is also dora. The indicators themselves are not framed.

## Furiten

* **Permanent:** any of your waits is in your own discards.
* **Temporary:** you passed on a winning tile; it clears with your next discard.
* **Riichi furiten:** you passed on a winning tile after declaring riichi; it lasts for the rest of
  the hand.
* Waits on tiles you already hold all four of do not count as tenpai.

## Draws

* **Exhaustive draw:** noten players pay 3,000 split among the tenpai players. The dealer keeps the
  seat when tenpai.
* **Nagashi mangan ⚙:** all of a player's discards are terminals or honors and none were called.
  It is paid as a mangan tsumo and replaces the noten payments.
* **Abortive draws ⚙:**
  * nine terminals (kyuushu kyuuhai) on your first turn with no calls made;
  * four identical wind discards on the first go-around (suufon renda);
  * four riichi (suucha riichi);
  * four kans by more than one player (suukaikan);
  * triple ron (sanchahou).
* After any draw the honba count goes up by one. An abortive draw keeps the dealer.

## Yaku

| Han (closed / open) | Yaku |
|---|---|
| 1 | Riichi, Ippatsu, Menzen tsumo, Pinfu, Iipeikou, Haitei, Houtei, Rinshan kaihou, Chankan |
| 1 | Tanyao (open allowed ⚙), Yakuhai (dragons, seat wind, round wind; a double wind counts twice) |
| 2 | Double riichi, Chiitoitsu, Toitoi, Sanankou, Sanshoku doukou, Sankantsu, Shousangen, Honroutou |
| 2 / 1 | Chanta, Ittsu, Sanshoku doujun |
| 3 | Ryanpeikou |
| 3 / 2 | Honitsu, Junchan |
| 6 / 5 | Chinitsu |

**Yakuman:**

* Kokushi musou (a 13-sided wait is a double ⚙)
* Suuankou (a single-tile wait is a double ⚙)
* Daisangen
* Shousuushii, Daisuushii (double ⚙)
* Tsuuiisou, Chinroutou, Ryuuiisou
* Chuuren poutou (junsei, the pure nine-sided wait, is a double ⚙)
* Suukantsu, Tenhou, Chiihou

Kazoe yakuman ⚙ applies at 13 han or more.

**Pao (responsibility):** a player who feeds the call that completes daisangen or daisuushii pays
the whole tsumo. On a ron by someone else, the responsible player and the discarder split it.

## Scoring

* **Fu:** 20 base.
  * +10 for a closed ron, +2 for tsumo (not with pinfu).
  * Pairs: dragon, seat-wind or round-wind pair +2 each (a double-wind pair is +4).
  * Waits: kanchan, penchan or tanki +2.
  * Triplets: 2 (simples) or 4 (terminals/honors) when open; double that when closed.
  * Kans are worth four times a triplet.
  * Round up to the next 10. An open hand that would score 20 fu becomes 30.
  * Fixed values: pinfu tsumo 20, chiitoitsu 25, pinfu ron 30.
* **Base points:** fu × 2^(han+2), capped at mangan (2,000).
  * Haneman 6–7 han, baiman 8–10, sanbaiman 11–12, kazoe yakuman 13+, yakuman 8,000 × multiplier.
  * Kiriage mangan ⚙ is off by default.
* **Payments:**
  * Ron: the discarder pays base × 4 (×6 when the winner is dealer).
  * Tsumo by a non-dealer: the dealer pays base × 2, the others pay base each.
  * Tsumo by the dealer: everyone pays base × 2.
  * Each payment rounds up to 100. Each honba adds 300 (100 from each payer on a tsumo).
* When a hand has several interpretations, the highest-scoring one counts.

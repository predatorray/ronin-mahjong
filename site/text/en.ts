import type { SiteText } from './types';

export const en: SiteText = {
  nav: { home: 'Play', calculator: 'Score calculator', 'how-to-play': 'How to play', yaku: 'Yaku list', scoring: 'Scoring table', rules: 'Rules' },
  guides: 'Guides',
  languages: 'Languages',
  play: 'Play now',
  invitation: 'Try it at the table: a game against three bots starts right away, without an account.',
  table: 'A game of riichi mahjong at the table of Ronin Mahjong, seen from the seat of the player',
  home: {
    title: 'Play Riichi Mahjong Online Free with Friends or Bots | Ronin Mahjong',
    description: 'Free Japanese mahjong in your browser. Play three bots or invite friends with a link. No sign-up, no download, and games against bots work offline.',
    h1: 'Ronin Mahjong: free riichi mahjong in your browser',
    body: `
<p>Ronin Mahjong is a free Japanese mahjong game for four players. It runs in the browser of a computer, a tablet or a phone. There is no account to create and nothing to download.</p>
<h2>Play against bots</h2>
<p>Three bots sit down with you as soon as you press <b>Play vs bots</b>. They come in three strengths. You can leave a game and continue it another day, and once the page has loaded completely you can play without a connection.</p>
<h2>Play with friends</h2>
<p>Host a room and send your friends the link, the six-character code or the QR code. Bots take the seats that stay empty. The browsers of the players connect directly to each other.</p>
<h2>A wall that nobody can peek at</h2>
<p>There is no server that deals the tiles. All players shuffle and encrypt the wall together, so nobody at the table can see a tile before it is drawn, and every hand is checked when it ends. Bots are the exception: they run in the browser of the host, who could in principle look at their tiles.</p>
<h2>The rules you know from other online games</h2>
<p>The standard rules are close to those of Tenhou and Mahjong Soul: red fives, open tanyao, ura dora, double ron and abortive draws. The host can change them. If you are new to the game, start with <a href="{link how-to-play}">how to play</a> and keep the <a href="{link yaku}">list of yaku</a> open next to the table. For a game with real tiles, the <a href="{link calculator}">score calculator</a> counts han and fu for you.</p>`,
  },
  calculator: {
    title: 'Riichi Mahjong Calculator: Score a Hand Online | Ronin Mahjong',
    description: 'Tap in a winning hand and see its yaku, han, fu and who pays how much. Free riichi mahjong score calculator with dora, honba and red fives.',
    h1: 'Riichi mahjong score calculator',
    body: `
<p>For a game with real tiles: enter the winning hand, and the calculator finds the yaku, counts han and fu, and says who pays how much. It is part of the free game Ronin Mahjong and uses the same scoring.</p>
<h2>How to use it</h2>
<ol>
<li>Tap the tiles of the hand. The last tile counts as the winning tile; tap another one in the hand to change that.</li>
<li>For a called set, choose chi, pon or kan first, then tap the tile. For chi, tap the lowest tile of the run.</li>
<li>Choose ron or tsumo, riichi, the seat wind and the round wind. A seat wind of east makes the winner the dealer.</li>
<li>Choose <b>Dora</b> and tap the indicators as they lie on the wall. The calculator works out which tiles are dora.</li>
<li>Open the details for the list of yaku, the han and fu, and the payment of each player.</li>
</ol>
<h2>What it counts</h2>
<p>It knows all standard yaku and yakuman, including those that depend on the moment, such as ippatsu, haitei, rinshan and chankan. If a hand can be read in several ways, it takes the one with the most points. Honba are included in the result. Riichi sticks on the table are not; they go to the winner as well.</p>
<p>Four rules differ between tables, so you can switch them: red fives, open tanyao, double yakuman and kiriage mangan.</p>
<h2>When it says “No yaku”</h2>
<p>Four sets and a pair are not enough to win. The hand also needs at least one yaku, and dora does not count as one. The <a href="{link yaku}">list of yaku</a> shows what is possible, and the <a href="{link scoring}">scoring table</a> explains how the points come about.</p>`,
  },
  guide: {
    'how-to-play': {
      title: 'How to Play Riichi Mahjong: Rules for Beginners | Ronin Mahjong',
      description: 'Learn riichi mahjong from the first tile: the tiles, a winning hand, chi, pon and kan, riichi, dora and furiten, with pictures.',
      h1: 'How to play riichi mahjong',
      body: `
<p>Riichi mahjong is the Japanese form of mahjong. Four players draw and discard tiles until one of them completes a hand. Everybody starts with 25,000 points, and whoever has the most points after the last hand wins the game.</p>
<h2>The tiles</h2>
<p>There are 136 tiles: 34 different ones, and four of each. Three suits run from 1 to 9. They are called characters (man), circles (pin) and bamboo (sou).</p>
{hand 123456789m}
{hand 123456789p}
{hand 123456789s}
<p>The other seven are the honors: the winds east, south, west and north, and the white, green and red dragon.</p>
{hand 1234z 567z}
<h2>A winning hand</h2>
<p>You hold 13 tiles and win with a 14th. A winning hand has four sets and a pair. A set is either a run, which is three consecutive numbers of one suit, or a triplet, which is three identical tiles. Honors cannot form runs.</p>
{hand 234m 567m 345p 88p 67s +8s}
<p>Two kinds of hands look different: seven pairs (chiitoitsu) and thirteen orphans (kokushi musou).</p>
<h2>A turn</h2>
<p>The dealer, who sits east, begins. On your turn you draw a tile and discard one, face up in front of you. Then the player to your right continues. If you draw the tile that completes your hand, you win by <b>tsumo</b> and all others pay. If somebody discards it, you can win by <b>ron</b>, and that player pays alone.</p>
<h2>You need a yaku</h2>
<p>This is the rule that most beginners trip over. A complete hand only wins if it has at least one yaku, a pattern or condition from a fixed list. Three of them are enough for your first games:</p>
<ul>
<li><b>Riichi:</b> declare that your closed hand is one tile away from winning.</li>
<li><b>Tanyao:</b> use only the numbers 2 to 8, no ones, nines or honors.</li>
<li><b>Yakuhai:</b> hold a triplet of dragons, of your own wind or of the wind of the round.</li>
</ul>
<p>The <a href="{link yaku}">yaku list</a> has all of them, with example hands.</p>
<h2>Calling tiles: chi, pon and kan</h2>
<p>You can take a tile that another player has just discarded to complete a set. The set then lies open on the table.</p>
<ul>
<li><b>Chi</b> completes a run. You can only call it on the player to your left.</li>
<li><b>Pon</b> completes a triplet, with a discard of any player.</li>
<li><b>Kan</b> is a set of four identical tiles. You draw a tile to replace the fourth one, and another dora indicator is turned over.</li>
</ul>
<p>Calls are fast, but they open your hand. An open hand cannot declare riichi, and many yaku are worth less or do not count at all. If in doubt, keep the hand closed.</p>
<h2>Riichi</h2>
<p>When your hand is closed and needs only one more tile, you can declare riichi with your discard. You bet 1,000 points and can no longer change your hand. In return, riichi counts as a yaku, and if you win you also look at the ura dora, the indicators under the wall.</p>
<h2>Dora</h2>
<p>A tile that lies face up on the wall points at the dora, which is the next tile in order. If the indicator is a 4, every 5 of that suit in your hand adds one han. After a 9 comes the 1. The winds go east, south, west, north; the dragons go white, green, red. Red fives are dora as well. Dora make a hand more expensive, but they are not a yaku.</p>
<h2>Furiten</h2>
<p>If you have discarded a tile that would complete your hand now, you are furiten and cannot win by ron, not even on another tile you are waiting for. You can still win by tsumo. For the other players this means that the tiles in your own discards are safe against you.</p>
<h2>How a hand and a game end</h2>
<p>If the wall runs out before anybody wins, players whose hand was one tile away from winning receive points from those whose hand was not. When the dealer wins, or was one tile away at such a draw, the dealer stays; otherwise the next player becomes dealer. A full game has an east and a south round, each with every player as dealer once. It takes at least eight hands.</p>
<p>How many points a hand is worth is a chapter of its own. The game counts them for you, and the <a href="{link scoring}">scoring table</a> shows how.</p>`,
    },
    yaku: {
      title: 'Riichi Mahjong Yaku List with Tile Examples | Ronin Mahjong',
      description: 'All yaku of riichi mahjong with their han, closed and open, a short explanation and an example hand in tiles. From riichi and tanyao to the yakuman.',
      h1: 'Riichi mahjong yaku list',
      body: `
<p>A hand needs at least one yaku to win. Each yaku is worth a number of han, and the han of all yaku in a hand are added up. Some are worth one han less after a call, and some only count in a closed hand.</p>
<p>In the examples, the winning tile stands apart on the right. Sets in a frame have been called; a frame with a dashed line is a closed kan, which leaves the hand closed. Dora and red fives add han but are not yaku.</p>
{yaku}
<h2 id="nagashi-mangan">Nagashi mangan</h2>
<p>This one is not a hand. If the wall runs out, all your discards were ones, nines and honors, and nobody called any of them, you are paid as if you had won a mangan by tsumo. It is an optional rule, and on by default in this game.</p>`,
    },
    scoring: {
      title: 'Riichi Mahjong Scoring Table: Han, Fu and Points | Ronin Mahjong',
      description: 'Points for every han and fu, for the dealer and the other players, by ron and tsumo. With the fu of each set and wait and two hands counted step by step.',
      h1: 'Riichi mahjong scoring table',
      body: `
<p>The points of a hand depend on its han and its fu. Han come from the <a href="{link yaku}">yaku</a> and the dora. Fu come from the shape of the hand and only matter below five han. If you have the tiles in front of you, the <a href="{link calculator}">score calculator</a> does all of this for you.</p>
<h2>If the winner is not the dealer</h2>
<p>The first line of a field is a ron, paid by the player who discarded the tile. The second line is a tsumo: what each of the others pays, and what the dealer pays.</p>
{points child}
<h2>If the winner is the dealer</h2>
<p>The dealer wins half as much again. By tsumo, all three others pay the same.</p>
{points dealer}
<h2>Five han and more</h2>
{limits}
<p>Some tables round 4 han 30 fu and 3 han 60 fu up to a mangan (kiriage mangan). In this game that is an option, and off by default.</p>
<h2>How to count fu</h2>
<p>Start with 20 fu, add what applies, and round up to the next ten.</p>
<table>
<thead><tr><th>What</th><th>Fu</th></tr></thead>
<tbody>
<tr><td>Ron with a closed hand</td><td>10</td></tr>
<tr><td>Tsumo (not with pinfu)</td><td>2</td></tr>
<tr><td>A wait on one kind of tile: the middle of a run, the 3 of 1-2 or the 7 of 8-9, or the pair</td><td>2</td></tr>
<tr><td>A pair of dragons, of your own wind or of the wind of the round</td><td>2</td></tr>
<tr><td>Open triplet of 2 to 8</td><td>2</td></tr>
<tr><td>Open triplet of ones, nines or honors</td><td>4</td></tr>
<tr><td>Closed triplet of 2 to 8</td><td>4</td></tr>
<tr><td>Closed triplet of ones, nines or honors</td><td>8</td></tr>
<tr><td>Kan</td><td>4 times the triplet</td></tr>
</tbody>
</table>
<p>Runs are worth nothing. Three cases are fixed: seven pairs are always 25 fu, pinfu is 20 fu by tsumo and 30 by ron, and an open hand has at least 30.</p>
<h2>Two hands, counted</h2>
{hand 234m 567m 345p 88p 67s +8s}
<p>Riichi, pinfu and tanyao, by ron, not the dealer. That makes 3 han. The fu are 20, plus 10 for a closed ron: 30. The player who discarded the 8 pays <b>3,900</b> points.</p>
{hand (666z) 111m 567p 99s 46s +5s}
<p>An open triplet of green dragons, by ron, not the dealer. That is yakuhai, 1 han. The fu are 20, plus 4 for the open dragons, 8 for the closed ones and 2 for the wait in the middle of 4-6. That makes 34, rounded up to 40. The hand is worth <b>1,300</b> points.</p>
<h2>Honba and riichi sticks</h2>
<p>Each honba, the counters for repeated hands, adds 300 points: all from the player who discarded the tile, or 100 from each player after a tsumo. The winner also takes the riichi sticks that lie on the table.</p>`,
    },
    rules: {
      title: 'Rules of Ronin Mahjong: Red Fives, Uma, Draws and Options',
      description: 'The exact riichi rules of Ronin Mahjong: length and end of the game, calls, riichi, furiten, abortive draws, double ron, uma and oka, and what the host can change.',
      h1: 'The rules of this game',
      body: `
<p>This page is for players who know riichi mahjong and want to know which variant they are playing. If the game is new to you, read <a href="{link how-to-play}">how to play</a> first. The defaults are close to those of Tenhou and Mahjong Soul. What is marked “option” can be changed before the game.</p>
<h2>Length and result</h2>
<ul>
<li>Four players and 136 tiles, with one red five in each suit (option).</li>
<li>East and south round, or only the east round (option). Everybody starts with 25,000 points.</li>
<li>If nobody has 30,000 points after the last hand, the game goes on into the next round until somebody does. It ends with the west round at the latest.</li>
<li>The game ends when a player falls below zero (option).</li>
<li>In the last hand, a dealer who leads with at least 30,000 points ends the game by winning or being one tile away at a draw (option).</li>
<li>For the result, 30,000 is subtracted and the rest is divided by 1,000. The places get +15, +5, −5 and −15, and the first place gets another 20.</li>
</ul>
<h2>Calls</h2>
<ul>
<li>Ron goes before pon and kan, and those go before chi.</li>
<li>After a call you cannot discard the tile you have just called, nor the tile at the other end of the run.</li>
<li>Open tanyao counts (option).</li>
<li>A closed kan turns over its dora indicator at once, an open or extended kan after the next discard.</li>
<li>If two players call ron on the same tile, both win (option). Three at once are an abortive draw.</li>
</ul>
<h2>Riichi</h2>
<ul>
<li>You need a closed hand, at least 1,000 points and at least four tiles left in the wall.</li>
<li>Ippatsu ends with your next discard or with any call.</li>
<li>After riichi, a closed kan is only possible with the tile you have just drawn, and only if your wait stays the same.</li>
</ul>
<h2>Furiten</h2>
<ul>
<li>You cannot win by ron while any tile you wait for is among your own discards.</li>
<li>If you pass on a winning tile, you cannot win by ron until your next discard. After riichi, this lasts until the end of the hand.</li>
</ul>
<h2>Draws</h2>
<ul>
<li>When the wall runs out, the players who are not waiting pay 3,000 points in total to those who are. The dealer stays if waiting.</li>
<li>Nagashi mangan counts (option).</li>
<li>A hand is aborted (option) if a player has nine different ones, nines and honors on the first turn, if the first four discards are the same wind, if all four players declare riichi, or if several players make four kans in total.</li>
</ul>
<h2>Points</h2>
<ul>
<li>13 han are a counted yakuman. Yakuman in one hand add up.</li>
<li>Four forms are worth a double yakuman (option): kokushi with 13 waits, suuankou that waits for the pair, the pure nine gates, and the four big winds.</li>
<li>Whoever feeds the third dragon set or the fourth wind set of an open yakuman is responsible for it: this player pays all of a tsumo, and half if somebody else discards the winning tile.</li>
<li>Rounding 4 han 30 fu up to a mangan is an option, and off by default.</li>
</ul>
<p>The points themselves are in the <a href="{link scoring}">scoring table</a>.</p>`,
    },
  },
  yakuGroups: { 1: 'One han', 2: 'Two han', 3: 'Three han', 6: 'Six han', 13: 'Yakuman' },
  yakuText: {
    riichi: 'You declare that your closed hand needs one more tile, and bet 1,000 points.',
    ippatsu: 'You win within one turn after riichi, before your next discard and before anybody makes a call.',
    menzenTsumo: 'You draw the winning tile yourself with a closed hand.',
    tanyao: 'Only tiles from 2 to 8: no ones, no nines, no honors. Some tables do not allow it in an open hand.',
    yakuhai: 'A triplet or kan of dragons, of your own wind or of the wind of the round. Each one is worth a han, and a wind that is both is worth two.',
    pinfu: 'Four runs and a pair that is worth no fu, with a wait on both ends of a run, here 5 and 8. The pair cannot be dragons, your own wind or the wind of the round.',
    iipeikou: 'Two identical runs, with the same numbers in the same suit.',
    haitei: 'You win by tsumo with the last tile of the wall.',
    houtei: 'You win by ron on the very last discard of the hand.',
    rinshan: 'You win with the tile that you draw after a kan.',
    chankan: 'Another player adds a tile to an open triplet to make a kan, and that is the tile you were waiting for.',
    doubleRiichi: 'You declare riichi with your very first discard, before anybody has made a call. It takes the place of riichi.',
    chiitoitsu: 'Seven different pairs. Always 25 fu.',
    sanshokuDoujun: 'The same run in all three suits.',
    ittsu: 'The runs 1-2-3, 4-5-6 and 7-8-9 in one suit.',
    chanta: 'Every set and the pair contain a one, a nine or an honor, and there is at least one run.',
    toitoi: 'Four triplets or kans and a pair.',
    sanankou: 'Three triplets that you have drawn yourself. The fourth set may be open. A triplet that you complete by ron does not count.',
    sanshokuDoukou: 'Triplets of the same number in all three suits.',
    sankantsu: 'Three kans, open or closed.',
    shousangen: 'Two triplets of dragons and a pair of the third dragon. The two triplets count as yakuhai as well, which makes at least four han.',
    honroutou: 'Only ones, nines and honors. It always comes together with toitoi or chiitoitsu.',
    honitsu: 'One suit together with honors.',
    junchan: 'Every set and the pair contain a one or a nine, there are no honors, and there is at least one run.',
    ryanpeikou: 'Two times two identical runs. It does not count as seven pairs.',
    chinitsu: 'Only tiles of one suit, without honors.',
    kokushi: 'One of each one, nine and honor, and a second copy of any of them.',
    suuankou: 'Four triplets that you have drawn yourself. By ron, the winning tile has to complete the pair.',
    daisangen: 'Triplets of all three dragons.',
    shousuushii: 'Triplets of three winds and a pair of the fourth.',
    daisuushii: 'Triplets of all four winds.',
    tsuuiisou: 'Only honors.',
    chinroutou: 'Only ones and nines.',
    ryuuiisou: 'Only green tiles: the 2, 3, 4, 6 and 8 of bamboo and the green dragon.',
    chuuren: 'In one suit 1-1-1-2-3-4-5-6-7-8-9-9-9 and one more tile of that suit, in a closed hand.',
    suukantsu: 'Four kans.',
    tenhou: 'The dealer wins with the first 14 tiles.',
    chiihou: 'A player who is not the dealer wins with the first tile they draw, before anybody has made a call.',
  },
  yakuhai: 'Yakuhai',
  han: (closed, open) => (closed === 13 ? (open === null ? 'Yakuman, closed only' : 'Yakuman') : open === null ? `${closed} han, closed only` : open === closed ? `${closed} han` : `${closed} han, ${open} open`),
  points: {
    han: (n) => `${n} han`,
    fu: (n) => `${n} fu`,
    ron: 'Ron',
    tsumo: 'Tsumo',
    all: (points) => `${points} each`,
    limit: 'Hand',
    child: 'Not the dealer',
    dealer: 'Dealer',
  },
};

/**
 * Tells what a winning hand is worth, for a game at a real table: the player taps in the tiles and how
 * the hand was won.
 */
import { ReactNode, useState } from 'react';
import { Box, ButtonBase, Menu, MenuItem } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import BackspaceRounded from '@mui/icons-material/BackspaceRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import DeleteRounded from '@mui/icons-material/DeleteRounded';
import RemoveRounded from '@mui/icons-material/RemoveRounded';
import { Circumstance, PLACES, Place, ScoreSheet, Verdict } from '../../engine/scoreSheet';
import type { RuleConfig } from '../../engine/rules';
import type { TileId } from '../../engine/tiles';
import type { MessageKey } from '../../i18n/en';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { CandyButton, RoundButton } from '../kit/candy';
import { BLUSH, CREAM, PLUM, PLUM_SOFT, ROSE, alpha } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { ChoiceBar, FormRow, Panel, Toggle } from '../kit/panel';
import { DoraProvider, NoDora } from '../tiles/dora';
import { FittedRow, FlatTile, MELD_TILE, MeldRow, afterGap, handUnits } from '../tiles/FlatTile';
import { tileLabel } from '../tiles/TileFace';
import { PointsText, WinDetails } from '../tiles/WinDetails';

const PLACE_TITLE: Record<Place, MessageKey> = {
  hand: 'calc.hand',
  chi: 'action.chi',
  pon: 'action.pon',
  kan: 'action.kan',
  ankan: 'calc.closedKan',
  dora: 'result.dora',
  ura: 'result.uraShort',
};

export function CalculatorPanel() {
  const m = useMetrics();
  const { t } = useT();
  const { sheet, setSheet, close, play } = useApp();
  const [chosen, setChosen] = useState<Place>('hand');
  const [details, setDetails] = useState(false);
  // the tiles under the wall only count after riichi
  const places = PLACES.filter((p) => p !== 'ura' || sheet.riichi !== 'none');
  const place = places.includes(chosen) ? chosen : 'hand';
  const { verdict } = sheet;

  if (details && verdict.type === 'win') {
    return (
      <Panel title={t('calc.title')} width={760} height={m.portrait ? undefined : 378} close={close} data-testid="calculator">
        <Details sheet={sheet} verdict={verdict} back={() => setDetails(false)} />
      </Panel>
    );
  }
  return (
    <Panel title={t('calc.title')} width={760} height={m.portrait ? 700 : 378} close={close} data-testid="calculator">
      <Box sx={{ height: '100%', display: 'grid', gridTemplateColumns: m.portrait ? 'minmax(0, 1fr)' : `minmax(0, 1fr) ${m(242)}px`, gridTemplateRows: m.portrait ? 'auto minmax(0, 1fr)' : 'minmax(0, 1fr)' }}>
        <Box sx={{ minWidth: 0, p: `${m(10)}px`, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gridAutoRows: 'max-content', alignContent: 'start', gap: `${m(6)}px`, overflowY: 'auto' }}>
          <SheetHand place={place} />
          <ChoiceBar label={t('calc.hand')} wide options={places.map((p) => ({ value: p, title: t(PLACE_TITLE[p]) }))} value={place} onChange={setChosen} testId="calc-place" />
          <TileKeys place={place} />
        </Box>
        <Box sx={{ minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', background: alpha(BLUSH, 0.7) }}>
          <Box sx={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto', p: `${m(10)}px` }}>
            <Options sheet={sheet} change={setSheet} />
          </Box>
          <Box
            data-testid="calc-verdict"
            data-verdict={verdict.type}
            sx={{ flexShrink: 0, minHeight: m(64), px: `${m(12)}px`, py: `${m(6)}px`, display: 'flex', alignItems: 'center', background: CREAM }}
          >
            {verdict.type === 'win' ? (
              <Worth
                verdict={verdict}
                details={() => {
                  play('tap');
                  setDetails(true);
                }}
              />
            ) : (
              <Box>
                <Box sx={{ fontSize: m(14), fontWeight: 800 }}>
                  {verdict.type === 'incomplete' ? t('calc.missing', { n: verdict.missing }) : t(`calc.${verdict.type}`)}
                </Box>
                {verdict.type !== 'noYaku' && <Box sx={{ fontSize: m(10.5), fontWeight: 500, color: PLUM_SOFT, lineHeight: 1.25 }}>{t('calc.hint')}</Box>}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    </Panel>
  );
}

type Win = Extract<Verdict, { type: 'win' }>;

function Worth({ verdict: { score, payment }, details }: { verdict: Win; details: () => void }) {
  const m = useMetrics();
  const { t, limit } = useT();
  return (
    <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: `${m(8)}px` }}>
      <Box sx={{ minWidth: 0, whiteSpace: 'nowrap' }}>
        <Box sx={{ fontSize: m(12), fontWeight: 800, color: score.limit ? ROSE : PLUM, textTransform: 'capitalize' }}>
          {score.limit ? limit(score.limit) : t('result.hanFu', { han: score.han, fu: score.fu })}
        </Box>
        <PointsText points={payment.total} size={24} />
      </Box>
      <CandyButton size={13} icon={ChevronRightRounded} iconLast onClick={details} data-testid="calc-details">
        {t('calc.details')}
      </CandyButton>
    </Box>
  );
}

/** The tiles that are on the sheet: the hand with its melds, and the indicators. */
function SheetHand({ place }: { place: Place }) {
  const m = useMetrics();
  const { t } = useT();
  const { sheet, setSheet, settings } = useApp();
  const [menu, setMenu] = useState<{ at: HTMLElement; meld: number } | null>(null);
  const { hand, winningTile, melds } = sheet;
  const ura = sheet.riichi !== 'none';
  const red = menu && menu.meld < melds.length ? sheet.hasRedFive(menu.meld) : null;
  const plain = { all: 'unset', cursor: 'pointer', borderRadius: 4, '&:focus-visible': { outline: `2px solid ${PLUM}` } } as const;
  const indicators = (key: MessageKey, tiles: readonly TileId[], at: Place) => (
    <Box data-testid={`calc-${at}`} sx={{ display: 'flex', alignItems: 'center', gap: `${m(3)}px`, fontSize: m(10.5), fontWeight: at === place ? 800 : 700, color: at === place ? ROSE : PLUM_SOFT }}>
      <span>{t(key)}</span>
      <NoDora>
        {tiles.map((id) => (
          <FlatTile key={id} tile={id} w={m(17)} />
        ))}
      </NoDora>
      {tiles.length === 0 && <span aria-hidden>–</span>}
    </Box>
  );
  return (
    <Box sx={{ px: `${m(8)}px`, py: `${m(5)}px`, borderRadius: `${m(14)}px`, background: '#fff', border: `1.5px solid ${BLUSH}`, display: 'grid', gap: `${m(4)}px` }}>
      <DoraProvider indicators={[...sheet.doraIndicators, ...(ura ? sheet.uraIndicators : [])]}>
        <Box data-testid="calc-hand" sx={{ height: m(46), display: 'flex', alignItems: 'center' }}>
          <FittedRow units={handUnits(hand.length, winningTile !== null, melds)} max={m(29)} justify="center">
            {hand.map((id) => (
              <Box component="button" key={id} sx={plain} onClick={() => setSheet(sheet.winOn(id))} aria-label={tileLabel(id)} title={t('calc.winOn')}>
                <FlatTile tile={id} w="var(--tile)" label={settings.showTileLabels} />
              </Box>
            ))}
            {winningTile !== null && (
              <span data-testid="calc-winning" style={afterGap}>
                <FlatTile tile={winningTile} w="var(--tile)" outlined label={settings.showTileLabels} />
              </span>
            )}
            {melds.map((meld, i) => (
              <Box
                component="button"
                key={meld.tiles[0]}
                sx={{ ...plain, ...afterGap }}
                onClick={(e: React.MouseEvent<HTMLElement>) => setMenu({ at: e.currentTarget, meld: i })}
                aria-haspopup="menu"
                aria-label={meld.tiles.map(tileLabel).join(' ')}
              >
                <MeldRow meld={meld} w={MELD_TILE} />
              </Box>
            ))}
          </FittedRow>
        </Box>
      </DoraProvider>
      <Box sx={{ minHeight: m(25), display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: `${m(2)}px ${m(13)}px` }}>
        {indicators('result.doraIndicators', sheet.doraIndicators, 'dora')}
        {ura && indicators('result.uraShort', sheet.uraIndicators, 'ura')}
      </Box>
      <Menu open={!!menu} anchorEl={menu?.at} onClose={() => setMenu(null)}>
        {red !== null && (
          <MenuItem
            role="menuitemcheckbox"
            aria-checked={red}
            selected={red}
            onClick={() => {
              setSheet(sheet.switchRedFive(menu!.meld));
              setMenu(null);
            }}
          >
            {t('calc.redFive')}
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            setSheet(sheet.removeMeld(menu!.meld));
            setMenu(null);
          }}
        >
          {t('calc.remove')}
        </MenuItem>
      </Menu>
    </Box>
  );
}

/** A key for each tile. In the last row there is room to take something back. */
function TileKeys({ place }: { place: Place }) {
  const m = useMetrics();
  const { t } = useT();
  const { sheet, setSheet, settings, play } = useApp();
  const reds = sheet.rules.redFives;
  const key = (kind: number, red = false) => {
    // the first copy of a five is the red one
    const id = kind * 4 + (red ? 0 : 1);
    return (
      <ButtonBase
        key={red ? `r${kind}` : kind}
        disableRipple
        disabled={!sheet.canPut(kind, red, place)}
        aria-label={red ? `${t('calc.redFive')} ${tileLabel(id)}` : tileLabel(id)}
        data-testid={`calc-key-${tileLabel(id)}`}
        onClick={() => {
          play('discard');
          setSheet(sheet.put(kind, red, place));
        }}
        sx={{
          p: `${m(2)}px 0`,
          transition: 'transform .12s',
          '&:active': { transform: 'scale(.88)' },
          '&.Mui-disabled': { opacity: 0.3 },
          '&.Mui-focusVisible': { outline: `2px solid ${PLUM}`, borderRadius: '4px' },
        }}
      >
        <FlatTile tile={id} w={m(28)} label={settings.showTileLabels} />
      </ButtonBase>
    );
  };
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${reds ? 10 : 9}, 1fr)`, justifyItems: 'center' }}>
      {[0, 1, 2].flatMap((suit) => [...Array.from({ length: 9 }, (_, n) => key(suit * 9 + n)), ...(reds ? [key(suit * 9 + 4, true)] : [])])}
      {Array.from({ length: 7 }, (_, n) => key(27 + n))}
      <Box sx={{ gridColumn: `span ${reds ? 3 : 2}`, display: 'flex', alignItems: 'center', gap: `${m(reds ? 10 : 6)}px` }}>
        <RoundButton
          icon={BackspaceRounded}
          label={t('calc.takeBack')}
          size={33}
          disabled={!sheet.canTakeBack(place)}
          data-testid="calc-take-back"
          onClick={() => {
            play('tap');
            setSheet(sheet.takeBack(place));
          }}
        />
        <RoundButton
          icon={DeleteRounded}
          label={t('calc.clear')}
          size={33}
          disabled={sheet.isEmpty}
          data-testid="calc-clear"
          onClick={() => {
            play('tap');
            setSheet(sheet.clear());
          }}
        />
      </Box>
    </Box>
  );
}

const RULES = ['redFives', 'openTanyao', 'doubleYakuman', 'kiriageMangan'] as const satisfies (keyof RuleConfig)[];
const WINDS = [0, 1, 2, 3] as const;

/** How the hand was won, and the rules of the table. */
function Options({ sheet, change }: { sheet: ScoreSheet; change: (sheet: ScoreSheet) => void }) {
  const m = useMetrics();
  const { t } = useT();
  const wind = (key: 'calc.seatWind' | 'calc.roundWind', value: number, set: (n: number) => ScoreSheet, testId: string) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(4)}px` }}>
      <Box sx={{ width: m(40), flexShrink: 0, fontSize: m(11), fontWeight: 700, color: PLUM_SOFT }}>{t(key)}</Box>
      <Rim>
        <ChoiceBar label={t(key)} wide options={WINDS.map((n) => ({ value: n, title: t(`wind.${n}`) }))} value={value} onChange={(n) => change(set(n))} testId={testId} />
      </Rim>
    </Box>
  );
  const chip = (key: MessageKey, c: Circumstance) => {
    const on = sheet.has(c);
    return (
      <ButtonBase
        disableRipple
        disabled={!sheet.allows(c)}
        aria-pressed={on}
        onClick={() => change(sheet.toggle(c))}
        data-testid={`calc-${c}`}
        sx={{
          minHeight: m(30),
          px: `${m(8)}px`,
          borderRadius: 99,
          fontFamily: 'inherit',
          fontSize: m(12),
          fontWeight: on ? 800 : 600,
          lineHeight: 1.1,
          color: on ? '#fff' : PLUM,
          background: on ? ROSE : '#fff',
          '&.Mui-disabled': { opacity: 0.45 },
          '&.Mui-focusVisible': { outline: `2px solid ${PLUM}` },
        }}
      >
        {t(key)}
      </ButtonBase>
    );
  };
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: `${m(7)}px` }}>
      <Rim>
        <ChoiceBar
          label={t('result.tsumo')}
          wide
          options={[
            { value: 'ron', title: t('result.ron') },
            { value: 'tsumo', title: t('result.tsumo') },
          ]}
          value={sheet.isTsumo ? 'tsumo' : 'ron'}
          onChange={(v) => change(sheet.set({ isTsumo: v === 'tsumo' }))}
          testId="calc-win"
        />
      </Rim>
      <Rim>
        <ChoiceBar
          label={t('yaku.riichi')}
          wide
          options={[
            { value: 'none', title: t('calc.noRiichi'), disabled: !sheet.canRiichi },
            { value: 'single', title: t('yaku.riichi'), disabled: !sheet.canRiichi },
            { value: 'double', title: t('calc.doubleRiichi'), disabled: !sheet.canRiichi },
          ]}
          value={sheet.riichi}
          onChange={(v) => change(sheet.setRiichi(v))}
          testId="calc-riichi"
        />
      </Rim>
      {wind('calc.seatWind', sheet.seatWind, (seatWind) => sheet.set({ seatWind }), 'calc-seat')}
      {wind('calc.roundWind', sheet.roundWind, (roundWind) => sheet.set({ roundWind }), 'calc-round')}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: `${m(6)}px` }}>
        {chip('yaku.ippatsu', 'ippatsu')}
        {chip(sheet.isTsumo ? 'yaku.haitei' : 'yaku.houtei', 'lastTile')}
        {chip(sheet.isTsumo ? 'yaku.rinshan' : 'yaku.chankan', 'kanTile')}
        {chip(sheet.seatWind === 0 ? 'yaku.tenhou' : 'yaku.chiihou', 'firstTurn')}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(8)}px`, px: `${m(6)}px`, fontWeight: 700, fontSize: m(13) }}>
        <Box sx={{ flex: 1 }}>{t('calc.honba')}</Box>
        <RoundButton icon={RemoveRounded} label={`${t('calc.honba')} −1`} size={26} disabled={sheet.honba === 0} onClick={() => change(sheet.set({ honba: sheet.honba - 1 }))} />
        <Box data-testid="calc-honba" sx={{ minWidth: m(22), textAlign: 'center', fontSize: m(15), fontWeight: 800 }}>
          {sheet.honba}
        </Box>
        <RoundButton
          icon={AddRounded}
          label={`${t('calc.honba')} +1`}
          size={26}
          disabled={sheet.honba === 99}
          data-testid="calc-honba-add"
          onClick={() => change(sheet.set({ honba: sheet.honba + 1 }))}
        />
      </Box>
      <Box sx={{ px: `${m(6)}px`, fontSize: m(12), fontWeight: 800, color: ROSE }}>{t('lobby.rules')}</Box>
      {RULES.map((rule) => (
        <FormRow key={rule} title={t(`rule.${rule}`)}>
          <Toggle label={t(`rule.${rule}`)} on={sheet.rules[rule]} onChange={(on) => change(sheet.set({ rules: { ...sheet.rules, [rule]: on } }))} />
        </FormRow>
      ))}
    </Box>
  );
}

/** The bars have the colour of the background here. */
function Rim({ children }: { children: ReactNode }) {
  return <Box sx={{ flex: 1, minWidth: 0, borderRadius: 99, border: '1.5px solid #fff' }}>{children}</Box>;
}

/** The yaku of the hand and who pays how much, as at the end of a hand in the game. */
function Details({ sheet, verdict: { score, payment }, back }: { sheet: ScoreSheet; verdict: Win; back: () => void }) {
  const m = useMetrics();
  const { t } = useT();
  const n = (points: number | undefined) => (points ?? 0).toLocaleString('en');
  const pays = !sheet.isTsumo
    ? t('calc.payRon', { n: n(payment.total) })
    : sheet.seatWind === 0
      ? t('calc.payAll', { n: n(payment.tsumoNonDealer) })
      : t('calc.payTsumo', { dealer: n(payment.tsumoDealer), others: n(payment.tsumoNonDealer) });
  return (
    <Box sx={{ minHeight: '100%', p: `${m(16)}px`, display: 'flex', flexDirection: 'column', gap: `${m(12)}px` }}>
      <Box sx={{ flex: 1, display: 'grid', alignContent: 'center' }}>
        <WinDetails
          hand={sheet.hand}
          winTile={sheet.winningTile!}
          melds={sheet.melds}
          score={score}
          points={payment.total}
          doraIndicators={sheet.doraIndicators}
          uraIndicators={sheet.uraIndicators}
        />
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(12)}px` }}>
        <Box sx={{ flex: 1 }}>
          <Box data-testid="calc-payment" sx={{ fontSize: m(14), fontWeight: 800, lineHeight: 1.25 }}>
            {pays}
          </Box>
          <Box sx={{ fontSize: m(11), fontWeight: 500, color: PLUM_SOFT, lineHeight: 1.3 }}>{t('calc.sticks')}</Box>
        </Box>
        <CandyButton icon={ChevronLeftRounded} size={15} onClick={back} data-testid="calc-back">
          {t('common.back')}
        </CandyButton>
      </Box>
    </Box>
  );
}

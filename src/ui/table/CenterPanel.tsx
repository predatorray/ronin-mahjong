/** The square in the middle of the table: round, tiles left, and the score of every player on their side. */
import LayersRounded from '@mui/icons-material/LayersRounded';
import { useT } from '../i18n';
import { PLUM, ROSE } from '../kit/colors';

/** the size it is drawn at, before it is scaled to the table */
const SIDE = 240;
const LABEL = '#ffe3a1';

export interface CenterPanelProps {
  roundWind: number;
  kyoku: number;
  /** null while the tiles are shuffled */
  tilesLeft: number | null;
  /** from the bottom counterclockwise */
  players: { wind: number; score: number; active: boolean }[];
}

/** E, S, W, N; in Chinese and Japanese the wind is a single character already. */
export function windLetter(wind: string): string {
  return wind[0].toUpperCase();
}

export function CenterPanel({ roundWind, kyoku, tilesLeft, players, side }: CenterPanelProps & { side: number }) {
  const { t, lang } = useT();
  const u = (n: number) => (n * side) / SIDE;
  const wind = (w: number) => t(`wind.${w}` as 'wind.0');
  return (
    <div
      data-testid="center"
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: u(30),
        border: `${u(5)}px solid transparent`,
        background: 'linear-gradient(#6d3155, #3f1735) padding-box, linear-gradient(#ffe3a1, #e5a13a) border-box',
        fontWeight: 800,
        color: '#fff',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {players.map((p, i) => (
        <div key={i} style={{ position: 'absolute', inset: u(7), display: 'grid', placeItems: 'end center', transform: `rotate(${i * -90}deg)` }}>
          <div
            style={{
              boxSizing: 'border-box',
              width: u(164),
              height: u(42),
              padding: `0 ${u(10)}px`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: u(7),
              borderRadius: u(21),
              color: p.active ? PLUM : '#fff',
              background: p.active ? 'linear-gradient(#fff3c4, #ffc64f)' : undefined,
              boxShadow: p.active ? `0 0 ${u(18)}px #ffc83d` : undefined,
            }}
          >
            <span
              aria-label={wind(p.wind)}
              style={{
                width: u(30),
                height: u(30),
                display: 'grid',
                placeItems: 'center',
                borderRadius: u(9),
                fontSize: u(21),
                color: p.wind === 0 ? '#fff' : PLUM,
                background: p.wind === 0 ? ROSE : '#f6dfe9',
              }}
            >
              {windLetter(wind(p.wind))}
            </span>
            <span data-testid={`score-${i}`} data-active={p.active || undefined} style={{ fontSize: u(28), lineHeight: 1 }}>
              {p.score}
            </span>
          </div>
        </div>
      ))}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: u(112),
          height: u(92),
          transform: 'translate(-50%, -50%)',
          display: 'grid',
          alignContent: 'center',
          justifyItems: 'center',
          gap: u(3),
          borderRadius: u(20),
          background: 'rgba(0,0,0,.25)',
          lineHeight: 1.1,
        }}
      >
        <span data-testid="round-label" style={{ fontSize: u(lang === 'en' ? 25 : 28), whiteSpace: 'nowrap', color: LABEL }}>
          {t('table.round', { wind: wind(roundWind), n: kyoku })}
        </span>
        <span title={t('table.tilesLeft')} style={{ display: 'flex', alignItems: 'center', gap: u(4), fontSize: u(21) }}>
          <LayersRounded style={{ fontSize: u(18) }} />
          <span data-testid="tiles-left">{tilesLeft ?? '–'}</span>
        </span>
      </div>
    </div>
  );
}

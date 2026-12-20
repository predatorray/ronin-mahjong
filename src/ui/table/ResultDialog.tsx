import { useEffect, useState } from 'react';
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, Table as MTable, TableBody, TableCell, TableRow, Typography } from '@mui/material';
import { GameSession } from '../../session/session';
import { DrawReason, HandResult, MeldState, SEATS } from '../../game/types';
import { TileId, compareTiles } from '../../engine/tiles';
import { Avatar } from '../avatars/Avatar';
import { Tile } from './Tile';
import { useNow } from '../hooks';

const DRAW_NAMES: Record<DrawReason, string> = {
  exhaustive: 'Exhaustive draw (ryuukyoku)',
  kyuushu: 'Abortive draw: nine terminals (kyuushu kyuuhai)',
  suufon: 'Abortive draw: four winds (suufon renda)',
  suucha: 'Abortive draw: four riichi (suucha riichi)',
  suukaikan: 'Abortive draw: four kans (suukaikan)',
  sanchahou: 'Abortive draw: triple ron (sanchahou)',
  aborted: 'Hand aborted',
};

const WIND = ['East', 'South', 'West', 'North'];
const AUTO_READY_S = 30;

function HandRow({ tiles, melds, win }: { tiles: TileId[]; melds: MeldState[]; win?: TileId }) {
  const sorted = [...tiles.filter((t) => t !== win)].sort(compareTiles);
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '2px', alignItems: 'flex-end' }}>
      {sorted.map((t) => (
        <Tile key={t} tile={t} w={30} />
      ))}
      {win !== undefined && (
        <Box sx={{ ml: 1 }}>
          <Tile tile={win} w={30} highlight="win" />
        </Box>
      )}
      {melds.map((m, i) => (
        <Box key={i} sx={{ ml: 1, display: 'flex', gap: '1px' }}>
          {m.tiles.map((t) => (
            <Tile key={t} tile={t} w={24} back={m.type === 'ankan' && (t === m.tiles[0] || t === m.tiles[3])} />
          ))}
        </Box>
      ))}
    </Box>
  );
}

export function ResultDialog({ session, result }: { session: GameSession; result: HandResult }) {
  const st = session.state;
  const mine = session.mySeats();
  const h = st.hand!;
  const waiting = mine.filter((s) => !h.ready[s]);
  const [opened] = useState(() => Date.now());
  const now = useNow(waiting.length > 0, 500);
  const left = Math.max(0, AUTO_READY_S - Math.floor((now - opened) / 1000));
  useEffect(() => {
    if (left === 0) mine.forEach((s) => session.ready(s));
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  const title =
    result.type === 'win'
      ? result.wins.map((w) => `${st.seats[w.seat].name}: ${w.from === null ? 'Tsumo' : 'Ron'}`).join(' · ')
      : DRAW_NAMES[result.draw ?? 'aborted'];

  return (
    <Dialog open maxWidth="md" fullWidth data-testid="result-dialog">
      <DialogTitle>
        <Typography component="div" variant="overline" color="text.secondary">
          {WIND[result.roundWind]} {result.kyoku} · {result.honba} honba
        </Typography>
        <Typography component="div" variant="h5" data-testid="result-title">
          {title}
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        {result.note && (
          <Typography color="warning.main" sx={{ mb: 1 }}>
            {result.note}
          </Typography>
        )}
        {result.wins.map((w, i) => (
          <Box key={i} sx={{ mb: 2 }} data-testid="result-win">
            <Stack direction="row" spacing={2} sx={{ alignItems: "center", mb: 1 }}>
              <Box sx={{ borderRadius: '50%', overflow: 'hidden', width: 64, height: 64 }}>
                <Avatar id={st.seats[w.seat].avatar} size={64} expression="happy" />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6">
                  {st.seats[w.seat].name} {w.from === null ? 'wins by self-draw' : `wins off ${st.seats[w.from].name}`}
                </Typography>
                <Typography color="secondary" data-testid="result-points">
                  {w.score.yakumanMultiplier > 0
                    ? w.score.limit
                    : `${w.score.han} han ${w.score.fu} fu${w.score.limit ? ` · ${w.score.limit}` : ''}`}{' '}
                  · {w.points.toLocaleString()} points
                </Typography>
                {w.pao !== undefined && <Chip size="small" color="warning" label={`Responsibility payment by ${st.seats[w.pao].name}`} />}
              </Box>
            </Stack>
            <HandRow tiles={w.hand} melds={w.melds} win={w.winTile} />
            <MTable size="small" sx={{ mt: 1 }} data-testid="yaku-list">
              <TableBody>
                {w.score.yaku.map((y) => (
                  <TableRow key={y.id}>
                    <TableCell>{y.name}</TableCell>
                    <TableCell align="right">{y.yakuman ? (y.yakuman > 1 ? 'Double yakuman' : 'Yakuman') : `${y.han} han`}</TableCell>
                  </TableRow>
                ))}
                {w.score.dora > 0 && (
                  <TableRow>
                    <TableCell>Dora</TableCell>
                    <TableCell align="right">{w.score.dora} han</TableCell>
                  </TableRow>
                )}
                {w.score.aka > 0 && (
                  <TableRow>
                    <TableCell>Red fives</TableCell>
                    <TableCell align="right">{w.score.aka} han</TableCell>
                  </TableRow>
                )}
                {w.score.ura > 0 && (
                  <TableRow>
                    <TableCell>Ura dora</TableCell>
                    <TableCell align="right">{w.score.ura} han</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </MTable>
          </Box>
        ))}
        {result.type === 'draw' && result.draw === 'exhaustive' && (
          <Box sx={{ mb: 2 }}>
            {result.nagashi.length > 0 && <Typography color="secondary">Nagashi mangan: {result.nagashi.map((s) => st.seats[s].name).join(', ')}</Typography>}
            {SEATS.filter((s) => result.tenpai.includes(s)).map((s) => (
              <Box key={s} sx={{ mb: 1 }}>
                <Typography variant="body2">{st.seats[s].name} — tenpai</Typography>
                <HandRow tiles={result.hands[s]} melds={h.melds[s]} />
              </Box>
            ))}
            {result.tenpai.length === 0 && <Typography color="text.secondary">Everyone is noten.</Typography>}
          </Box>
        )}
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
          <Typography variant="body2">Dora indicators</Typography>
          {result.doraIndicators.map((t) => (
            <Tile key={t} tile={t} w={22} />
          ))}
          {result.uraIndicators.length > 0 && (
            <>
              <Typography variant="body2" sx={{ ml: 2 }}>
                Ura
              </Typography>
              {result.uraIndicators.map((t) => (
                <Tile key={t} tile={t} w={22} />
              ))}
            </>
          )}
        </Stack>
        <Divider sx={{ my: 1 }} />
        <MTable size="small" data-testid="score-changes">
          <TableBody>
            {SEATS.map((s) => (
              <TableRow key={s}>
                <TableCell>{st.seats[s].name}</TableCell>
                <TableCell align="right" sx={{ color: result.deltas[s] > 0 ? 'success.main' : result.deltas[s] < 0 ? 'error.main' : undefined, fontWeight: 700 }}>
                  {result.deltas[s] > 0 ? '+' : ''}
                  {result.deltas[s].toLocaleString()}
                </TableCell>
                <TableCell align="right">{result.scoresAfter[s].toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </MTable>
      </DialogContent>
      <DialogActions>
        <Typography variant="caption" color="text.secondary" sx={{ flex: 1, pl: 2 }}>
          {waiting.length === 0 ? 'Waiting for other players…' : `Continuing in ${left}s`}
        </Typography>
        {waiting.length > 0 && (
          <Button variant="contained" onClick={() => mine.forEach((s) => session.ready(s))} data-testid="result-ok">
            OK
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

import { NUM_KINDS } from '../engine/tiles';

/** Reference (slow, exhaustive) shanten used as a test oracle. */
/**
 * Standard-form shanten (4 sets + pair). `counts` are the concealed tiles; `meldCount` the number of
 * declared melds. Returns -1 for a complete hand.
 */
export function slowStandardShanten(counts: readonly number[], meldCount = 0): number {
  const c = counts.slice();
  let best = 8;

  const evaluate = (m: number, t: number, p: number) => {
    const mm = m + meldCount;
    const tt = Math.min(t, 4 - mm);
    const sh = 8 - 2 * mm - tt - p;
    if (sh < best) best = sh;
  };

  const cutTaatsu = (start: number, m: number, t: number, p: number) => {
    let i = start;
    while (i < NUM_KINDS && c[i] === 0) i++;
    if (i >= NUM_KINDS) {
      evaluate(m, t, p);
      return;
    }
    if (m + t + meldCount < 4) {
      if (c[i] >= 2) {
        c[i] -= 2;
        cutTaatsu(i, m, t + 1, p);
        c[i] += 2;
      }
      if (i < 27) {
        const pos = i % 9;
        if (pos <= 7 && c[i + 1] > 0) {
          c[i]--;
          c[i + 1]--;
          cutTaatsu(i, m, t + 1, p);
          c[i]++;
          c[i + 1]++;
        }
        if (pos <= 6 && c[i + 2] > 0) {
          c[i]--;
          c[i + 2]--;
          cutTaatsu(i, m, t + 1, p);
          c[i]++;
          c[i + 2]++;
        }
      }
    }
    // treat one copy as isolated
    c[i]--;
    cutTaatsu(i, m, t, p);
    c[i]++;
  };

  const cutMentsu = (start: number, m: number, p: number) => {
    let i = start;
    while (i < NUM_KINDS && c[i] === 0) i++;
    if (i >= NUM_KINDS) {
      cutTaatsu(0, m, 0, p);
      return;
    }
    if (c[i] >= 3) {
      c[i] -= 3;
      cutMentsu(i, m + 1, p);
      c[i] += 3;
    }
    if (i < 27 && i % 9 <= 6 && c[i + 1] > 0 && c[i + 2] > 0) {
      c[i]--;
      c[i + 1]--;
      c[i + 2]--;
      cutMentsu(i, m + 1, p);
      c[i]++;
      c[i + 1]++;
      c[i + 2]++;
    }
    cutMentsu(i + 1, m, p);
  };

  // without a designated pair
  cutMentsu(0, 0, 0);
  // with each possible pair
  for (let k = 0; k < NUM_KINDS; k++) {
    if (c[k] >= 2) {
      c[k] -= 2;
      cutMentsu(0, 0, 1);
      c[k] += 2;
    }
  }
  return best;
}


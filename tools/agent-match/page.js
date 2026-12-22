/**
 * Runs inside every player's browser (Playwright init script, before the app loads).
 *  - records every public game event with a wall-clock time
 *  - describes the table in text, from this player's point of view only
 *  - lists the legal moves together with the on-screen buttons that play them
 * It reads the `window.__ronin` session, which the app exposes on `?test=1` URLs.
 */
(() => {
  const M = (window.__match = { log: [], ready: false });
  let T, H, seenPrompt = null, promptId = 0;

  const poll = setInterval(async () => {
    const s = window.__ronin;
    if (!s) return;
    clearInterval(poll);
    s.bus.subscribe({ event: (ev, sender) => M.log.push({ ms: Date.now(), ev, sender }), private() {} });
    // same module instances as the app (Vite dev server)
    T = await import('/src/engine/tiles.ts');
    H = await import('/src/game/helpers.ts');
    M.ready = true;
  }, 5);

  // for the audience: show each player's model on the name plates instead of "You" and "Player"
  const { seat: mySeat, labels = [] } = window.__matchLabels ?? {};
  setInterval(() => {
    labels.forEach((label, x) => {
      const pill = document.querySelector(`[data-testid=seat-badge-${(x - mySeat + 4) % 4}] > div:nth-of-type(3)`)?.firstChild;
      if (label && pill?.nodeType === Node.TEXT_NODE && ['You', 'Player'].includes(pill.data)) pill.data = label;
    });
  }, 250);

  const WIND = ['East', 'South', 'West', 'North'];
  const HONOR = ['East', 'South', 'West', 'North', 'White', 'Green', 'Red'];
  const kindText = (k) => (k >= 27 ? HONOR[k - 27] : T.kindToString(k));
  const tile = (id) => (T.isRed(id) ? `${kindText(T.kindOf(id))}(red)` : kindText(T.kindOf(id)));
  const sorted = (ids) => [...ids].sort(T.compareTiles).map(tile).join(' ');

  /** 'result', a prompt id, or null while other players act */
  M.status = () => {
    const s = window.__ronin;
    if (!M.ready || !s?.state.hand) return null;
    if (s.state.hand.step === 'result' || s.state.phase === 'ended') return 'result';
    const p = s.humans.get(s.viewSeat())?.prompt;
    if (!p) return null;
    if (p !== seenPrompt) {
      seenPrompt = p;
      promptId++;
    }
    return promptId;
  };

  M.describe = () => {
    const s = window.__ronin;
    const st = s.state;
    const h = st.hand;
    const me = s.viewSeat();
    const o = s.humans.get(me).prompt.options;
    const nameOf = (x) => (x === me ? 'You' : st.seats[x].name);
    const rel = (x) => ['you', 'on your right, plays after you', 'across', 'on your left, plays before you'][(x - me + 4) % 4];
    const wind = (x) => WIND[(x - h.dealer + 4) % 4];
    const drawn = o.kind === 'turn' ? o.drawn : null;
    const faceOf = new Map(o.hand.map((t) => [t.index, t.tile]));
    const dora = H.knownDoraIndicators(h).map((t) => kindText(T.doraFromIndicator(T.kindOf(t))));

    const lines = [
      `${WIND[st.roundWind]} ${st.kyoku}, honba ${st.honba}, riichi sticks on table ${st.riichiSticks}, tiles left ${H.liveRemaining(h)}. Dora: ${dora.join(', ') || '-'}`,
    ];
    for (let r = 0; r < 4; r++) {
      const x = (me + r) % 4;
      const melds = h.melds[x].map((m) => `${m.type}[${m.tiles.map(tile).join(' ')}]`).join(' ');
      const pond = h.discards[x].map((d) => tile(d.tile) + (d.riichi ? '(RIICHI)' : '') + (d.calledBy !== undefined ? '(called)' : ''));
      lines.push(
        `${nameOf(x)} (${wind(x)}${x === h.dealer ? ', dealer' : ''}${r ? `, ${rel(x)}` : ''}) ${st.scores[x]} pts${h.riichi[x] ? ', IN RIICHI' : ''}. Open sets: ${melds || 'none'}. Discards: ${pond.join(' ') || 'none'}`,
      );
    }
    lines.push(`Your hand: ${sorted(o.hand.filter((t) => t.index !== drawn).map((t) => t.tile))}${drawn !== null ? `  + drew ${tile(faceOf.get(drawn))}` : ''}`);

    const choices = [];
    const add = (label, action, ...click) => choices.push({ label, action, click });
    const names = (idx) => idx.map((i) => tile(faceOf.get(i))).join(' ');
    const handTile = (i) => `[data-testid=my-hand] [data-index="${i}"]`;
    const button = (id) => `[data-testid=action-${id}]`;
    const byLook = (indices) => {
      const seen = new Map();
      for (const i of indices) {
        const t = tile(faceOf.get(i));
        // prefer the drawn copy, which does not tell others anything about the hand
        if (!seen.has(t) || i === drawn) seen.set(t, i);
      }
      return [...seen].sort((a, b) => T.compareTiles(faceOf.get(a[1]), faceOf.get(b[1])));
    };
    if (o.kind === 'turn') {
      if (o.tsumo) add('TSUMO (win now)', 'tsumo', button('tsumo'));
      for (const [t, i] of byLook(o.riichi)) add(`RIICHI, discarding ${t}`, 'riichi', button('riichi'), handTile(i));
      o.ankan.forEach((g, i) => add(`closed KAN of ${names([g[0]])}`, 'ankan', button(`ankan-${i}`)));
      o.kakan.forEach((x, i) => add(`added KAN with ${names([x])}`, 'kakan', button(`kakan-${i}`)));
      if (o.kyuushu) add('abort the hand (nine different terminals/honors)', 'kyuushu', button('kyuushu'));
      for (const [t, i] of byLook(o.discards)) add(`discard ${t}`, 'discard', handTile(i));
    } else {
      lines.push(`${st.seats[o.from].name} discarded ${tile(o.tile)}. You may claim it.`);
      if (o.ron) add(`RON (win now) on ${tile(o.tile)}`, 'ron', button('ron'));
      add('pass', 'pass', button('pass'));
      o.pon.forEach((p, i) => add(`PON with ${names(p)}`, 'pon', button(`pon-${i}`)));
      o.chi.forEach((c, i) => add(`CHI with ${names(c)}`, 'chi', button(`chi-${i}`)));
      o.kan.forEach((k, i) => add(`open KAN with ${names(k)}`, 'kan', button(`kan-${i}`)));
    }
    // what the game itself does when a timer runs out: pass, or discard the drawn tile
    const drawnAt = choices.findIndex((c) => c.action === 'discard' && c.click[0] === handTile(drawn));
    const fallback = o.kind === 'call' ? choices.findIndex((c) => c.action === 'pass') : drawnAt >= 0 ? drawnAt : choices.length - 1;
    return { seat: me, hand: h.seq, fallback, kind: o.kind, text: lines.join('\n'), choices };
  };

  M.ended = () => window.__ronin.state.phase === 'ended';

  M.standings = () => {
    const st = window.__ronin.state;
    return `Final standings: ${st.final.map((f) => `${f.rank}. ${st.seats[f.seat].name} ${f.score} (${f.points > 0 ? '+' : ''}${f.points})`).join(', ')}`;
  };

  M.result = () => {
    const st = window.__ronin.state;
    const r = st.hand.result;
    const how = r.wins.length
      ? r.wins.map((w) => `${st.seats[w.seat].name} wins ${w.points} points ${w.from === null ? 'by tsumo' : `off ${st.seats[w.from].name}`}: ${w.score.yaku.map((y) => y.name).join(', ')}`).join('; ')
      : `Draw (${r.draw}). Tenpai: ${r.tenpai.map((x) => st.seats[x].name).join(', ') || 'nobody'}`;
    return `${how}. Scores: ${st.seats.map((x, i) => `${x.name} ${r.scoresAfter[i]}`).join(', ')}`;
  };
})();

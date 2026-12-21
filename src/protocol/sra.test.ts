import { describe, expect, it } from 'vitest';
import { modPow } from 'bigint-crypto-utils';
import {
  commitmentsOf,
  decryptWithShares,
  encryptAndShuffle,
  generatePrimes,
  individualKeysOf,
  lockDeck,
  mainKeyOf,
  newSeatSecrets,
  shareOf,
  tileEncoding,
  verifyShare,
} from './sra';
import { createSim, waitFor } from '../test-support/sim';
import { ScriptDecider } from '../test-support/rig';

describe('SRA fair-deal primitives', () => {
  it('four parties shuffle and lock; each card needs all four keys', async () => {
    const primes = await generatePrimes(48);
    const enc = tileEncoding(primes);
    const decode = new Map(enc.map((v, i) => [v, i]));
    const secrets = await Promise.all([0, 1, 2, 3].map(() => newSeatSecrets(primes)));
    let deck = enc.slice();
    for (const s of secrets) deck = encryptAndShuffle(deck, mainKeyOf(primes, s));
    for (const s of secrets) deck = lockDeck(deck, mainKeyOf(primes, s), individualKeysOf(primes, s));
    const n = primes.p * primes.q;
    const commits = secrets.map(commitmentsOf);
    const seen = new Set<number>();
    for (let i = 0; i < 136; i++) {
      const shares = secrets.map((s) => shareOf(s, i));
      shares.forEach((sh, seat) => expect(verifyShare(sh, commits[seat][i])).toBe(true));
      const tile = decode.get(decryptWithShares(deck[i], shares, n));
      expect(tile).toBeDefined();
      seen.add(tile!);
      // three keys are not enough
      expect(decode.get(decryptWithShares(deck[i], shares.slice(0, 3), n))).toBeUndefined();
    }
    expect(seen.size).toBe(136);
  });

  it('encodings are quadratic residues modulo both primes (no Legendre leak)', async () => {
    const primes = await generatePrimes(40);
    for (const m of tileEncoding(primes)) {
      expect(modPow(m, (primes.p - 1n) / 2n, primes.p)).toBe(1n);
      expect(modPow(m, (primes.q - 1n) / 2n, primes.q)).toBe(1n);
    }
  });

  it('a forged key does not match the commitment', async () => {
    const primes = await generatePrimes(40);
    const s = await newSeatSecrets(primes);
    const commits = commitmentsOf(s);
    const share = shareOf(s, 5);
    expect(verifyShare(share, commits[5])).toBe(true);
    expect(verifyShare({ ...share, d: (BigInt('0x' + share.d) + 2n).toString(16) }, commits[5])).toBe(false);
    expect(verifyShare({ ...share, i: 6 }, commits[6])).toBe(false);
    expect(verifyShare(share, undefined)).toBe(false);
  });

  it('the shuffle step is a uniform permutation (mental-poker-toolkit >= 1.0.2)', async () => {
    const primes = await generatePrimes(32);
    const key = (await newSeatSecrets(primes, 0)).mainE;
    const main = mainKeyOf(primes, { mainE: key, mainD: '1', individual: [], salts: [] });
    const deck = [2n, 3n, 4n, 5n];
    const encrypted = deck.map((m) => main.encrypt(m));
    const seen = new Map<string, number>();
    for (let t = 0; t < 4800; t++) {
      const out = encryptAndShuffle(deck, main);
      expect([...out].sort()).toEqual([...encrypted].sort());
      const k = out.map((c) => encrypted.indexOf(c)).join('');
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    // all 24 orders appear, each roughly 200 times (the old toolkit shuffle reached only 6)
    expect(seen.size).toBe(24);
    for (const c of seen.values()) expect(c).toBeGreaterThan(120);
  });
});

describe('cheating is detected', () => {
  it('a seat that duplicates a card during the shuffle fails the end-of-hand audit', async () => {
    const sim = createSim({
      multiPeer: true,
      seatKind: 'human',
      deciders: () => new ScriptDecider(),
      // seat 2 replaces card 1 with a copy of card 0 (it cannot know what they are)
      shuffleOverride: (seat, deck, seq) => (seat === 2 && seq === 1 ? [deck[0], deck[0], ...deck.slice(2)] : null),
    });
    await sim.start();
    await waitFor(() => sim.host.state.hand?.step === 'result', 60_000);
    const r = sim.host.state.hand!.result!;
    expect(r.draw).toBe('aborted');
    expect(r.note).toMatch(/audit failed/);
    expect(r.deltas).toEqual([0, 0, 0, 0]);
    sim.close();
  });
});

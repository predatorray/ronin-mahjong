# Fair-deal protocol

Ronin Mahjong has no game server. Four browsers agree on one totally ordered event log (Raft, via
[dandelion-mesh](https://github.com/predatorray/dandelion-mesh)) and each runs the same deterministic
reducer (`src/game/reducer.ts`) over it. The wall is shuffled and dealt with the SRA commutative
encryption scheme from [mental-poker-toolkit](https://github.com/predatorray/mental-poker-toolkit), so
nobody, including the host, can see or choose tiles they should not.

## Per hand

| Step | Who | Event | What happens |
|------|-----|-------|--------------|
| keygen | seat 1 | `keygen {p, q}` | Publishes two primes. Everyone derives the tile encoding: the first 136 integers ≥ 2 that are quadratic residues mod p **and** mod q (so the Legendre symbol of a ciphertext reveals nothing). |
| shuffle | seats 1→4 | `shuffle {deck}` | Each seat encrypts every card with a secret main exponent and shuffles with a CSPRNG Fisher–Yates. |
| lock | seats 1→4 | `lock {deck, commits}` | Each seat removes its main layer and adds one individual exponent per position, publishing `SHA-256(index ‖ d ‖ salt)` for each individual decryption key. |
| play | everyone | | Position *i* holds `m^(e1ᵢ·e2ᵢ·e3ᵢ·e4ᵢ)`; it is readable only with all four `dᵢ`. |
| audit | everyone | `audit {all shares}` | After the hand, every seat publishes all 136 keys. Each client decrypts the whole wall and checks that it is exactly the 136 tiles. |

Wall layout (positions in the final deck): 0–51 starting hands (13 per seat, dealer first),
52–121 live wall, 122–125 replacement tiles, 126–130 dora indicators, 131–135 ura indicators. A kan
shortens the live wall by one.

## Seeing and showing tiles

* **Draws.** When a position enters seat X's hand (a draw, the deal or a replacement draw), every
  other seat sends X its key for that position in an RSA-encrypted private message (`shares`). X
  checks each key against its commitment and decrypts. No event is needed for the draw itself: the
  reducer knows which position comes next.
* **Public reveals.** Dora indicators are requested by the reducer. Each seat publishes its key
  (`reveal`), and the face becomes public when all four keys are in and verified.
* **Discards, calls, wins.** The acting seat publishes the tile *with all four keys* (`RevealedTile`).
  Everyone verifies the commitments and decrypts, so a player cannot claim a tile they do not hold.
  Ron, tsumo, tenpai and nine-terminals claims reveal the whole hand the same way. The reducer then
  validates furiten, yaku and waits on the revealed tiles.

## Why it is fair

* **Nobody knows the order.** Every seat's shuffle composes with the others'. One honest shuffler
  is enough to make the order uniformly random to everyone else.
* **Nobody can peek.** Reading a position takes the individual keys of all four seats, and keys are
  only handed to the seat that draws that position.
* **Nobody can lie about a tile.** Keys are bound by hash commitments, published before play starts.
  The SRA primes are public, so without commitments a player could compute a fake exponent that
  "decrypts" to any tile they like.
* **Nobody can tamper with the deck.** A seat that duplicates or replaces ciphertexts during the
  shuffle is caught by the end-of-hand audit. The hand is then voided (see
  `src/protocol/sra.test.ts`).
* **No hidden information leaks through calls.** Every seat answers every discard (pass or claim). The
  log therefore never shows who *could* have called.

## Known limitations

* Bots and AI seats are run by the host, so the host could in principle read their hands.
* Seat 1 picks the primes. A malicious seat could pick weak primes; the reducer does not
  primality-test them (it must stay synchronous).
* A player who leaves for good takes their keys with them. The host can replace the seat with a bot,
  which voids the current hand.
* Message authenticity relies on dandelion-mesh's `sender` field, not on per-event signatures.
* The default SRA prime size is 64 bits (configurable as `sraBits`). That is fast, but a determined
  attacker with offline discrete-log tooling could break it within a long game. Raise it for
  high-stakes play; 128–256 bits is still fast in modern browsers.

## Implementation notes

* `src/protocol/sra.ts` builds on mental-poker-toolkit ≥ 1.0.2: `generateShamirRivestAdleman` for keys
  (random exponents coprime to φ, fast), `EncodedDeck.encrypt/decrypt/encryptIndividually`, and
  `EncodedDeck.shuffle()` (uniform CSPRNG Fisher–Yates). Both were fixed upstream for this game
  ([mental-poker-toolkit#4](https://github.com/predatorray/mental-poker-toolkit/pull/4)).
* dandelion-mesh ≥ 1.0.2 chunks messages larger than PeerJS's ~16 KB JSON limit, announces Raft commits
  immediately, backs off by conflict index for late joiners, and keeps its storage-backed log working when
  sessionStorage is full ([dandelion-mesh#4–#6](https://github.com/predatorray/dandelion-mesh/pulls?q=is%3Apr+is%3Amerged)).
* The RSA key bundle, the per-hand SRA secrets and the Raft log are kept in `sessionStorage`, so a
  refreshed tab can rejoin mid-hand.

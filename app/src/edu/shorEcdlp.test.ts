/**
 * The Shor-style ECDLP attack: a seeded, fully deterministic run must
 * recover the private key on the shipped toy curve, with the candidate
 * verified against the public key. Also pinned: honest failure — a
 * maxSamples budget too small to find a collision reports verified:false,
 * never a guess.
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_TOY_CURVE,
  basePoint,
  generateKeypair,
  scalarMul,
} from "./toycrypto";
import { shorEcdlpAttack, type AttackOutcome, type RandomBytes } from "./shorEcdlp";

/** Tiny deterministic byte stream (xorshift) — reproducible attack runs. */
function seededBytes(seed: number): RandomBytes {
  let state = seed >>> 0;
  return (count) => {
    const out = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      state >>>= 0;
      out[i] = state & 0xff;
    }
    return out;
  };
}

/** Drain the attack generator to its final outcome. */
function runAttack(
  spec: {
    curve: typeof DEFAULT_TOY_CURVE;
    Q: readonly [bigint, bigint];
    maxSamples: number;
  },
  nextBytes: RandomBytes,
): AttackOutcome {
  const it = shorEcdlpAttack(spec, nextBytes);
  let next = it.next();
  while (!next.done) next = it.next();
  return next.value;
}

describe("shorEcdlpAttack", () => {
  it(
    "recovers the seeded keypair's d on the shipped toy curve, verified",
    { timeout: 120_000 },
    () => {
      const curve = DEFAULT_TOY_CURVE;
      const keypair = generateKeypair(curve, seededBytes(0x5eed));
      const outcome = runAttack(
        { curve, Q: keypair.Q, maxSamples: 20_000_000 },
        seededBytes(0xd1ce),
      );
      expect(outcome.verified).toBe(true);
      expect(outcome.candidate).toBe(keypair.d);
      // The attack's own public check, asserted independently here:
      // candidate·G must equal Q.
      const G = basePoint(curve);
      const back = scalarMul(curve, outcome.candidate, G);
      expect(back).not.toBeNull();
      expect(back?.[0]).toBe(keypair.Q[0]);
      expect(back?.[1]).toBe(keypair.Q[1]);
      // Sanity: samples in the promised √q ballpark, not a lucky first draw
      // and not a full sweep of the ~2^31 subgroup.
      expect(outcome.samples).toBeGreaterThan(1_000);
      expect(outcome.samples).toBeLessThan(1_000_000);
      // At least one period relation was actually consumed.
      expect(outcome.relations).toBeGreaterThan(0);
    },
  );

  it("fails honestly when the budget cannot reach a collision", () => {
    const curve = DEFAULT_TOY_CURVE;
    const keypair = generateKeypair(curve, seededBytes(0x5eed));
    // √q ≈ 46k, so 100 samples essentially never collide: the attack must
    // exhaust the budget and report verified:false with candidate 0 —
    // an honest "no relation found", not a fabricated key.
    const outcome = runAttack(
      { curve, Q: keypair.Q, maxSamples: 100 },
      seededBytes(0xd1ce),
    );
    expect(outcome.verified).toBe(false);
    expect(outcome.candidate).toBe(0n);
    expect(outcome.samples).toBe(100);
  });

  it("is deterministic: the same seed replays the same run", () => {
    const curve = DEFAULT_TOY_CURVE;
    const keypair = generateKeypair(curve, seededBytes(0x5eed));
    const a = runAttack({ curve, Q: keypair.Q, maxSamples: 5_000 }, seededBytes(77));
    const b = runAttack({ curve, Q: keypair.Q, maxSamples: 5_000 }, seededBytes(77));
    expect(a).toEqual(b);
  });
});

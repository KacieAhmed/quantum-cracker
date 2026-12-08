/**
 * Classical simulation of Shor-style ECDLP period-finding, on the toy curve.
 *
 * What the quantum algorithm does: Shor's ECDLP reduction prepares a
 * superposition of scalar pairs (c1, c2) and uses the QFT to sample integer
 * relations c1 + c2·d ≡ 0 (mod q) — vectors of the "period lattice" that the
 * hidden scalar structure induces. Enough such relations pin d down.
 *
 * What this module does: simulates the MEASUREMENT OUTCOMES classically. A
 * relation (c1, c2) with c1·G + c2·Q = O is exactly what the QFT would
 * reveal, and birthday-collision sampling over random pairs (u, v) finds the
 * same relations without a quantum register: when two distinct pairs map to
 * the same curve point, their difference IS a period relation, and solving
 * it gives a candidate d that is then verified publicly (candidate·G == Q).
 *
 * The result is honest at both ends: this recovers the toy key in seconds,
 * and the same attack on secp256k1 would need ~10^38 relations and a quantum
 * computer no one can build. The recovered key is verified by public-key
 * equality only — the attack never touches real keys, addresses, or wallets.
 *
 * Pure relative to its inputs; the RNG is injected. The generator yields
 * progress after each batch so a UI can drive it across animation frames.
 */

import {
  mod,
  modInverse,
  pointAdd,
  pointEquals,
  scalarMul,
  type ToyCurve,
  type ToyPoint,
} from "./toycrypto";

/** Progress after each batch: samples drawn and relations found so far. */
export interface AttackProgress {
  samples: number;
  relations: number;
}

export interface AttackOutcome {
  /** The recovered scalar in [1, q); verified against the public key. */
  candidate: bigint;
  /** Samples drawn before the winning relation appeared. */
  samples: number;
  /** Period relations (collisions) found along the way, winning one included. */
  relations: number;
  /** True: candidate·G == Q checked by public key arithmetic. */
  verified: boolean;
}

export interface AttackSpec {
  curve: ToyCurve;
  /** The public point whose discrete log is sought: Q = d·G. */
  Q: NonNullable<ToyPoint>;
  /** Give up honestly after this many samples (never expected for the toy q). */
  maxSamples: number;
}

/** Batch size between progress yields. */
const BATCH = 2_000;

export type RandomBytes = (count: number) => Uint8Array;

/**
 * Run the attack. Yields progress after each batch; returns the outcome.
 * Uninformative relations (c2 sharing a factor with q) are discarded and
 * sampling continues; verified:false means maxSamples passed with no
 * winning relation.
 */
export function* shorEcdlpAttack(
  spec: AttackSpec,
  nextBytes: RandomBytes,
): Generator<AttackProgress, AttackOutcome, void> {
  const { curve, Q, maxSamples } = spec;
  const q = curve.q;
  const G: NonNullable<ToyPoint> = [curve.gx, curve.gy];

  // One scalar mult per sample is saved by precomputing nothing — each sample
  // draws a fresh (u, v) pair and computes u·G + v·Q (two double-and-adds).
  const seen = new Map<string, readonly [u: bigint, v: bigint]>();
  let samples = 0;
  let relations = 0;
  let sinceYield = 0;

  while (samples < maxSamples) {
    const u = drawScalar(nextBytes, q);
    const v = drawScalar(nextBytes, q);
    samples += 1;
    sinceYield += 1;

    const point = pointAdd(curve, scalarMul(curve, u, G), scalarMul(curve, v, Q));
    if (point === null) continue; // u·G = −v·Q is itself a valid but unneeded relation — skip
    const key = `${point[0]},${point[1]}`;
    const previous = seen.get(key);
    if (previous === undefined) {
      seen.set(key, [u, v]);
    } else {
      relations += 1;
      // (u1 − u2)·G + (v1 − v2)·Q = O  ⇒  d ≡ (u2 − u1)·(v1 − v2)^−1 (mod q)
      const c1 = mod(previous[0] - u, q);
      const c2 = mod(v - previous[1], q);
      if (c2 !== 0n && gcd(c2, q) === 1n) {
        const candidate = mod(c1 * modInverse(c2, q), q);
        const check = scalarMul(curve, candidate, G);
        if (pointEquals(check, Q)) {
          return { candidate, samples, relations, verified: true };
        }
      }
      // Uninformative relation (c2 shares a factor with q, or the candidate
      // failed the public check): keep sampling — the QFT analogy tolerates
      // discarded measurement outcomes. The later pair replaces the stored
      // one; either works for future collisions.
      seen.set(key, [u, v]);
    }

    if (sinceYield >= BATCH) {
      sinceYield = 0;
      yield { samples, relations };
    }
  }
  // maxSamples exhausted without a verified relation.
  return { candidate: 0n, samples, relations, verified: false };
}

/** Uniform draw in [1, q) from the injected randomness (rejection-sampled). */
function drawScalar(nextBytes: RandomBytes, q: bigint): bigint {
  const width = 4;
  const maxValue = 1n << (8n * BigInt(width));
  const rejectAbove = maxValue - (maxValue % q);
  for (;;) {
    const bytes = nextBytes(width);
    const value = Array.from(bytes).reduce((acc, byte) => (acc << 8n) | BigInt(byte), 0n);
    if (value < rejectAbove && value % q !== 0n) return value % q;
  }
}

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    [x, y] = [y, x % y];
  }
  return x;
}

/**
 * The toy curve's coherence is load-bearing for the honest framing: the
 * panel claims a ~32-bit breakable-by-design curve with subgroup order q,
 * and the Shor-style demo verifies candidates against Q = d·G. If the
 * shipped constants were wrong, the demo would lie about what it solved.
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_TOY_CURVE,
  basePoint,
  generateKeypair,
  isOnCurve,
  mod,
  modInverse,
  pointAdd,
  pointEquals,
  scalarMul,
  subgroupOrderByBsgs,
  type ToyPoint,
} from "./toycrypto";

const CURVE = DEFAULT_TOY_CURVE;
const G = basePoint(CURVE);

/** The point at infinity (identity), for the group-law checks. */
const O: ToyPoint = null;

/** Tiny deterministic byte stream (xorshift) for reproducible keypairs. */
function seededBytes(seed: number): (count: number) => Uint8Array {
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

describe("DEFAULT_TOY_CURVE", () => {
  it("has a coherent generator: on-curve with subgroup order q", () => {
    expect(isOnCurve(CURVE, G)).toBe(true);
    expect(subgroupOrderByBsgs(CURVE, G)).toBe(CURVE.q);
  });

  it("lives in the promised size class (~2^32 field, ~2^31 subgroup)", () => {
    expect(CURVE.p).toBe(4_294_967_311n);
    expect(CURVE.p > 2n ** 32n).toBe(true);
    expect(CURVE.p < 2n ** 33n).toBe(true);
    expect(CURVE.q > 2n ** 30n).toBe(true);
    expect(CURVE.q < 2n ** 32n).toBe(true);
  });
});

describe("toy curve group law", () => {
  it("treats O as the identity: G + O = G", () => {
    expect(pointEquals(pointAdd(CURVE, G, O), G)).toBe(true);
    expect(pointEquals(pointAdd(CURVE, O, G), G)).toBe(true);
  });

  it("computes 2G and checks G + (−G) = O", () => {
    const twoG = scalarMul(CURVE, 2n, G);
    expect(isOnCurve(CURVE, twoG)).toBe(true);
    const minusG: ToyPoint = [G[0], mod(-G[1], CURVE.p)];
    expect(pointEquals(pointAdd(CURVE, G, minusG), O)).toBe(true);
  });

  it("is consistent: (2+3)·G = 2·G + 3·G", () => {
    const lhs = scalarMul(CURVE, 5n, G);
    const rhs = pointAdd(CURVE, scalarMul(CURVE, 2n, G), scalarMul(CURVE, 3n, G));
    expect(pointEquals(lhs, rhs)).toBe(true);
  });

  it("reduces scalars mod q: q·G = O and (q+1)·G = G", () => {
    expect(pointEquals(scalarMul(CURVE, CURVE.q, G), O)).toBe(true);
    expect(pointEquals(scalarMul(CURVE, CURVE.q + 1n, G), G)).toBe(true);
  });
});

describe("modInverse", () => {
  it("round-trips: x · x⁻¹ ≡ 1 (mod p)", () => {
    for (const x of [2n, 3n, 12345n, CURVE.p - 1n]) {
      expect(mod(x * modInverse(x, CURVE.p), CURVE.p)).toBe(1n);
    }
  });
});

describe("generateKeypair", () => {
  it("derives Q = d·G with d in [1, q)", () => {
    const { d, Q } = generateKeypair(CURVE, seededBytes(0xc0ffee));
    expect(d >= 1n).toBe(true);
    expect(d < CURVE.q).toBe(true);
    expect(pointEquals(Q, scalarMul(CURVE, d, G))).toBe(true);
  });

  it("is fresh per call — distinct seeds give distinct keys", () => {
    const a = generateKeypair(CURVE, seededBytes(1));
    const b = generateKeypair(CURVE, seededBytes(2));
    expect(a.d).not.toBe(b.d);
  });
});

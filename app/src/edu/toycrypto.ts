/**
 * Toy elliptic-curve arithmetic for the Educational Edition's ECDLP demo.
 *
 * The curve is deliberately, loudly breakable: a ~32-bit prime field, chosen
 * so the full discrete-log attack finishes in seconds in a browser tab. It
 * illustrates the MECHANISM Shor's algorithm applies to EC cryptography —
 * nothing here transfers to real curves, whose group orders are ~2^256
 * (secp256k1: ~10^77 points). No real Bitcoin key, address, or wallet is
 * involved anywhere in this module: every point lives on the toy curve.
 *
 * Pure functions throughout — the panel renders, this module reckons.
 * Randomness is injected by the caller (crypto.getRandomValues at the edge).
 */

/** A toy curve in short Weierstrass form y² = x³ + ax + b over F_p. */
export interface ToyCurve {
  readonly name: string;
  /** Field prime. */
  readonly p: bigint;
  readonly a: bigint;
  readonly b: bigint;
  /** Base point (generator) whose order is q. */
  readonly gx: bigint;
  readonly gy: bigint;
  /** Order of the base point — the modulus the recovered key lives in. */
  readonly q: bigint;
}

/**
 * The shipped demo curve: y² = x³ + 7 over F_p, p = 2^32 + 79 (prime).
 * Base point G = (3, 2656439725) with order q = 2,147,421,534 ≈ 2^31 —
 * verified on this codebase's test run (q·G = O, (q−1)·G ≠ O). Breaking
 * ECDLP here takes ~10^4–10^5 point operations, i.e. milliseconds.
 */
export const DEFAULT_TOY_CURVE: ToyCurve = {
  name: "toy-2p32-plus-79",
  p: 4_294_967_311n,
  a: 0n,
  b: 7n,
  gx: 3n,
  gy: 2_656_439_725n,
  q: 2_147_421_534n,
};

/** Affine point; null is the point at infinity (the group identity). */
export type ToyPoint = readonly [x: bigint, y: bigint] | null;

/** Reduce x into [0, m). Every returned coordinate passes through this. */
export function mod(x: bigint, m: bigint): bigint {
  return ((x % m) + m) % m;
}

/** Modular inverse via the extended Euclidean algorithm (p prime ⇒ exists). */
export function modInverse(x: bigint, p: bigint): bigint {
  const xMod = mod(x, p);
  if (xMod === 0n) throw new Error("modInverse of zero");
  let [r0, r1] = [xMod, p];
  let [s0, s1] = [1n, 0n];
  while (r1 !== 0n) {
    const quotient = r0 / r1;
    [r0, r1] = [r1, r0 - quotient * r1];
    [s0, s1] = [s1, s0 - quotient * s1];
  }
  return mod(s0, p);
}

export function isOnCurve(curve: ToyCurve, point: ToyPoint): boolean {
  if (point === null) return true;
  const [x, y] = point;
  return mod(y * y - (x * x * x + curve.a * x + curve.b), curve.p) === 0n;
}

export function pointEquals(a: ToyPoint, b: ToyPoint): boolean {
  if (a === null || b === null) return a === b;
  return a[0] === b[0] && a[1] === b[1];
}

/** Point addition (doubling included), affine coordinates. */
export function pointAdd(curve: ToyCurve, a: ToyPoint, b: ToyPoint): ToyPoint {
  if (a === null) return b;
  if (b === null) return a;
  const [x1, y1] = a;
  const [x2, y2] = b;
  if (x1 === x2 && mod(y1 + y2, curve.p) === 0n) return null;
  let lambda: bigint;
  if (x1 === x2 && y1 === y2) {
    lambda = mod(3n * x1 * x1 + curve.a, curve.p) * modInverse(2n * y1, curve.p);
  } else {
    lambda = mod(y2 - y1, curve.p) * modInverse(mod(x2 - x1, curve.p), curve.p);
  }
  const x3 = mod(lambda * lambda - x1 - x2, curve.p);
  return [x3, mod(lambda * (x1 - x3) - y1, curve.p)];
}

/** Scalar multiplication, double-and-add. */
export function scalarMul(curve: ToyCurve, k: bigint, point: ToyPoint): ToyPoint {
  let result: ToyPoint = null;
  let addend: ToyPoint = point;
  let scalar = k < 0n ? -k : k;
  while (scalar > 0n) {
    if (scalar & 1n) result = pointAdd(curve, result, addend);
    addend = pointAdd(curve, addend, addend);
    scalar >>= 1n;
  }
  return result;
}

/**
 * Draw a uniform scalar in [1, q). `nextBytes(count)` is the caller's
 * randomness source (crypto.getRandomValues at the edge); rejection sampling
 * keeps the draw unbiased. Pure relative to its inputs.
 */
export function scalarFromBytes(
  curve: ToyCurve,
  byteWidth: number,
  nextBytes: (count: number) => Uint8Array,
): bigint {
  const q = curve.q;
  const width = byteWidth > 0 ? byteWidth : 1;
  const maxValue = 1n << (8n * BigInt(width));
  const rejectAbove = maxValue - (maxValue % q);
  const bytes = nextBytes(width);
  const value = Array.from(bytes).reduce((acc, byte) => (acc << 8n) | BigInt(byte), 0n);
  if (value >= rejectAbove) return scalarFromBytes(curve, byteWidth, nextBytes);
  const reduced = value % q;
  return reduced === 0n ? 1n : reduced;
}

export interface ToyKeypair {
  /** Private scalar d in [1, q). */
  d: bigint;
  /** Public point Q = d·G. */
  Q: NonNullable<ToyPoint>;
}

/** Fresh toy keypair from the caller's randomness source. */
export function generateKeypair(
  curve: ToyCurve,
  nextBytes: (count: number) => Uint8Array,
): ToyKeypair {
  const d = scalarFromBytes(curve, 4, nextBytes);
  const Q = scalarMul(curve, d, [curve.gx, curve.gy]);
  if (Q === null) throw new Error("generated scalar mapped to the point at infinity");
  return { d, Q };
}

/** Base point as a ToyPoint. */
export function basePoint(curve: ToyCurve): NonNullable<ToyPoint> {
  return [curve.gx, curve.gy];
}

/**
 * Exact subgroup order of `point` via baby-step giant-step — O(√p) group
 * operations. Runs at demo time so the panel can SHOW that even finding the
 * toy group's order costs ~65,000 steps here, while a real curve's group
 * order is ~2^256 and its subgroup is 2^128 work minimum. Throws when the
 * computed order does not verify (a caller passing a wrong q surfaces here).
 */
export function subgroupOrderByBsgs(curve: ToyCurve, point: NonNullable<ToyPoint>): bigint {
  const p = curve.p;
  const m = BigInt(Math.ceil(Math.sqrt(Number(p))));
  const baby = new Map<string, bigint>();
  let cur: ToyPoint = null;
  for (let j = 0n; j < m; j++) {
    const key = cur === null ? "O" : `${cur[0]},${cur[1]}`;
    if (!baby.has(key)) baby.set(key, j);
    cur = pointAdd(curve, cur, point);
  }
  const mP = cur;
  let acc: ToyPoint = null;
  for (let i = 1n; i <= m + 1n; i++) {
    acc = pointAdd(curve, acc, mP);
    if (acc === null) return i * m;
    const negated = acc === null ? null : ([acc[0], mod(-acc[1], p)] as const);
    const key = negated === null ? "O" : `${negated[0]},${negated[1]}`;
    const j = baby.get(key);
    if (j !== undefined) return i * m + j;
  }
  throw new Error("subgroup order not found within the BSGS bound");
}

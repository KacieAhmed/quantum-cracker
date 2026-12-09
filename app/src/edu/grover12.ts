/**
 * Exact-statevector Grover over a 12-bit Bitcoin TEST keyspace.
 *
 * A faithful TypeScript port of the validated Python/Qiskit reference
 * (`quantum/grover/src/qcracker_grover/`): the same toy bit-mixer, the same
 * default schedule, the same classical preimage ground truth, and the same
 * exact success probability sin^2((2t+1)·theta). Where the Python engine
 * compiles the oracle to a reversible compute-compare-uncompute circuit and
 * evolves the statevector with Qiskit, this port evolves the amplitude
 * vector directly: the oracle is a phase flip on the marked candidates
 * (unitary-equivalent to the circuit) and diffusion is inversion about the
 * mean — the same Grover operator, exactly simulated. The test suite pins
 * the port to the engine's validated benchmark: 4,096 candidates, 50
 * iterations, exact success probability 0.9999453461.
 *
 * Everything here is a toy: the "keyspace" is 2^12 candidates mixed to
 * 12-bit test addresses — a stand-in for the shape of mnemonic→address
 * derivation, NOT BIP-39/PBKDF2, and no real Bitcoin is involved.
 */

/** 64-bit golden-ratio constant — standard mixer material (toy.py GOLDEN). */
const GOLDEN = 0x9e3779b97f4a7c15n;

/** Research doc §4.1 demo constant — the default target test address. */
export const DEFAULT_TARGET = 0b10110011;

/** Keyspace width of the shipped demo: 12 qubits → 4,096 candidates. */
export const N_BITS = 12;

/** Union of primitive types matching the Python reference (toy.py). */
export type Primitive =
  | { kind: "xorShiftRight"; r: number }
  | { kind: "xorShiftLeft"; s: number }
  | { kind: "xorConst"; c: bigint }
  | { kind: "rotateLeft"; k: number }
  | { kind: "toffoliShift"; r: number; s: number };

/** Three mixing rounds with width-adaptive, deterministic parameters (toy.py). */
export function defaultSchedule(b: number): Primitive[] {
  if (b < 2) throw new Error("keyspace width must be at least 2 bits");
  const out: Primitive[] = [];
  const mask = (1n << BigInt(b)) - 1n;
  for (let rnd = 0; rnd < 3; rnd++) {
    out.push({ kind: "xorShiftRight", r: 1 + (rnd % (b - 1)) });
    out.push({ kind: "xorShiftLeft", s: 1 + ((rnd * 5) % (b - 1)) });
    if (b >= 3) {
      const r2 = 1 + (rnd % (b - 1));
      let s2 = 1 + ((rnd + 1) % (b - 1));
      if (s2 === r2) s2 = 1 + (r2 % (b - 1));
      out.push({ kind: "toffoliShift", r: r2, s: s2 });
    }
    out.push({ kind: "xorConst", c: (GOLDEN >> BigInt(16 * rnd)) & mask });
    out.push({ kind: "rotateLeft", k: 1 + ((rnd * 3) % (b - 1)) });
  }
  return out;
}

/** Classical twin: interpret the primitive list on a b-bit integer (toy.py). */
export function applyPrimitives(
  x: number,
  b: number,
  primitives: readonly Primitive[],
): number {
  const mask = (1 << b) - 1;
  let acc = x & mask;
  for (const p of primitives) {
    switch (p.kind) {
      case "xorShiftRight":
        acc ^= acc >>> p.r;
        break;
      case "xorShiftLeft":
        acc = (acc ^ ((acc << p.s) & mask)) & mask;
        break;
      case "xorConst":
        acc ^= Number(p.c) & mask;
        break;
      case "rotateLeft": {
        const k = p.k % b;
        if (k) acc = ((acc << k) | (acc >>> (b - k))) & mask;
        break;
      }
      case "toffoliShift":
        for (let i = b - 1; i >= Math.max(p.r, p.s); i--) {
          const bi = (acc >>> (i - p.r)) & 1;
          const bs = (acc >>> (i - p.s)) & 1;
          acc ^= (bi & bs) << i;
        }
        break;
    }
  }
  return acc;
}

/** The "derived test address" of candidate x: low a_bits of the mixed value. */
export function toyAddress(
  x: number,
  b: number,
  aBits: number,
  primitives: readonly Primitive[],
): number {
  return applyPrimitives(x, b, primitives) & ((1 << aBits) - 1);
}

/**
 * Exhaustive classical scan of the full keyspace — the ground truth (toy.py
 * find_preimages). 2^12 = 4,096 candidates: this scan is instantaneous and
 * is what the quantum run's result is verified against.
 */
export function findPreimages(
  target: number,
  nBits: number,
  aBits: number,
  primitives: readonly Primitive[],
): number[] {
  const preimages: number[] = [];
  for (let x = 0; x < 1 << nBits; x++) {
    if (toyAddress(x, nBits, aBits, primitives) === target) preimages.push(x);
  }
  return preimages;
}

/** floor(pi / (4·asin(sqrt(M/N)))) — the IBM tutorial formula (engine.py). */
export function optimalIterations(nBits: number, marked: number): number {
  if (marked <= 0) throw new Error("marked count must be positive");
  return Math.floor(Math.PI / (4 * Math.asin(Math.sqrt(marked / (1 << nBits)))));
}

/** sin^2((2t+1)·theta) with sin(theta) = sqrt(M/N) (engine.py). */
export function theoreticalSuccess(
  nBits: number,
  marked: number,
  iterations: number,
): number {
  const theta = Math.asin(Math.sqrt(marked / (1 << nBits)));
  return Math.sin((2 * iterations + 1) * theta) ** 2;
}

export interface Grover12Run {
  nBits: number;
  keyspaceSize: number;
  target: number;
  /** The ground truth the run is verified against. */
  classicalPreimages: number[];
  markedCount: number;
  iterations: number;
  oracleCalls: number;
  /** Exact success probability of the final statevector (no shot noise). */
  exactSuccessProbability: number;
  theoreticalSuccessProbability: number;
  /** Exact probability of measuring a marked candidate after each iteration, index 0 = after 0 iterations. */
  perIteration: number[];
}

/**
 * One exact Grover run at the 12-bit toy scale (engine.py run(), statevector
 * mode). Deterministic: no RNG anywhere — the statevector is evolved exactly
 * from the uniform superposition, and the reported probability is the exact
 * marked amplitude weight, never a sample.
 */
export function runExactGrover12(target: number = DEFAULT_TARGET): Grover12Run {
  const schedule = defaultSchedule(N_BITS);
  const preimages = findPreimages(target, N_BITS, N_BITS, schedule);
  const marked = new Set(preimages);
  const m = preimages.length;
  if (m === 0) throw new Error(`no candidate derives to target ${target}`);
  const iterations = optimalIterations(N_BITS, m);

  // Real amplitude vector: the Grover state stays real from the uniform
  // start, so one Float64Array of 2^12 amplitudes is the full statevector.
  const size = 1 << N_BITS;
  const state = new Float64Array(size).fill(1 / Math.sqrt(size));
  const perIteration: number[] = [];
  let probability = 0;
  const record = (): void => {
    let sum = 0;
    for (const x of marked) {
      const amplitude = state[x] ?? 0;
      sum += amplitude * amplitude;
    }
    probability = sum;
    perIteration.push(sum);
  };
  record();

  for (let t = 1; t <= iterations; t++) {
    // Oracle: phase flip on the marked basis states — unitary-equivalent to
    // the Python engine's compiled compute-compare-uncompute circuit.
    for (const x of marked) state[x] = -(state[x] ?? 0);
    // Diffusion: inversion about the mean (H^⊗ · 2|0⟩⟨0|−I · H^⊗).
    let mean = 0;
    for (let i = 0; i < size; i++) mean += state[i] ?? 0;
    mean /= size;
    for (let i = 0; i < size; i++) state[i] = 2 * mean - (state[i] ?? 0);
    record();
  }

  return {
    nBits: N_BITS,
    keyspaceSize: size,
    target,
    classicalPreimages: preimages,
    markedCount: m,
    iterations,
    oracleCalls: iterations,
    exactSuccessProbability: probability,
    theoreticalSuccessProbability: theoreticalSuccess(N_BITS, m, iterations),
    perIteration,
  };
}

/** Exact marked weight after iteration t — throws on an out-of-range t
 * rather than letting `undefined` flow into a displayed quantity. */
export function probabilityAfter(run: Grover12Run, t: number): number {
  const p = run.perIteration[t];
  if (p === undefined || t < 0 || t > run.iterations) {
    throw new Error(`no probability recorded for iteration ${t}`);
  }
  return p;
}

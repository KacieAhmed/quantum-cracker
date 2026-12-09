/**
 * Pins for the exact-statevector Grover port. The numbers must agree with
 * the validated Python/Qiskit reference (`quantum/grover`): the toy mixer's
 * classical ground truth, the optimal iteration count, and the exact
 * success probability 0.9999453461 for the shipped 12-qubit benchmark.
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_TARGET,
  N_BITS,
  applyPrimitives,
  defaultSchedule,
  findPreimages,
  optimalIterations,
  probabilityAfter,
  runExactGrover12,
  theoreticalSuccess,
} from "./grover12";

describe("toy mixer (port of toy.py)", () => {
  const schedule = defaultSchedule(12);

  it("matches the Python engine's classical ground truth for the default target", () => {
    // Python: M = 1, preimages = [278] (verified against the reference this session).
    const preimages = findPreimages(DEFAULT_TARGET, N_BITS, N_BITS, schedule);
    expect(preimages).toEqual([278]);
  });

  it("is a bijection over the keyspace — the property the reversible oracle needs", () => {
    const seen = new Set<number>();
    for (let x = 0; x < 1 << N_BITS; x++) seen.add(applyPrimitives(x, N_BITS, schedule));
    expect(seen.size).toBe(1 << N_BITS);
  });
});

describe("exact 12-qubit Grover run (port of engine.py)", () => {
  const run = runExactGrover12();

  it("uses the optimal iteration count: 50 for 4,096 candidates with one marked", () => {
    expect(run.markedCount).toBe(1);
    expect(run.iterations).toBe(50);
    expect(optimalIterations(N_BITS, 1)).toBe(50);
    expect(run.oracleCalls).toBe(50);
  });

  it("reproduces the validated benchmark probability 0.9999453461 exactly", () => {
    expect(run.exactSuccessProbability.toFixed(10)).toBe("0.9999453461");
  });

  it("agrees with the closed form sin^2((2t+1)·theta) at every iteration", () => {
    expect(run.theoreticalSuccessProbability.toFixed(10)).toBe("0.9999453461");
    expect(Math.abs(run.exactSuccessProbability - run.theoreticalSuccessProbability)).toBeLessThan(1e-12);
    run.perIteration.forEach((p, t) => {
      const theory = theoreticalSuccess(N_BITS, run.markedCount, t);
      expect(Math.abs(p - theory)).toBeLessThan(1e-9);
    });
  });

  it("amplifies monotonically toward the peak within t_opt iterations", () => {
    // The optimum is the first sin² peak for M=1, so the exact curve rises.
    let prev = probabilityAfter(run, 0);
    for (let t = 1; t <= run.iterations; t++) {
      const p = probabilityAfter(run, t);
      expect(p).toBeGreaterThan(prev);
      prev = p;
    }
  });

  it("starts from the uniform superposition: 1/4096 exact probability at t=0", () => {
    expect(probabilityAfter(run, 0)).toBeCloseTo(1 / 4096, 15);
  });

  it("rejects out-of-range iteration lookups instead of returning undefined", () => {
    expect(() => probabilityAfter(run, run.iterations + 1)).toThrow();
  });
});

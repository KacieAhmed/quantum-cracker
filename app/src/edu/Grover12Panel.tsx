import { useEffect, useState } from "react";
import { DEFAULT_TARGET, probabilityAfter, runExactGrover12, type Grover12Run } from "./grover12";

type Phase =
  | { kind: "idle" }
  /** Full run computed up front; the reveal steps through it for the viewer. */
  | { kind: "running"; run: Grover12Run; iteration: number; startedAt: number }
  | { kind: "done"; run: Grover12Run; elapsedMs: number };

/** Classical search needs ~N/2 oracle calls on average; Grover needs t_opt. */
const CLASSICAL_EXPECTED_CALLS = 2_048;

/** Probability display: the exact quantity, never rounded into a claim. */
function pct(p: number): string {
  return `${(p * 100).toFixed(4)}%`;
}

/**
 * The centerpiece demo: Grover's algorithm over a 4,096-candidate Bitcoin
 * TEST keyspace, simulated with an exact 12-qubit statevector. The run is
 * deterministic (no RNG), the probability shown at every step is the exact
 * marked amplitude weight, and the final number is pinned by tests to the
 * validated Python/Qiskit benchmark (0.9999453461). A millisecond-scale
 * browser simulation of 12 simulated qubits — the honesty is the point:
 * the same circuit at the real 2^128 phrase scale is astronomically out of
 * reach, and nothing here touches real Bitcoin.
 */
export function Grover12Panel() {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });

  // The reveal loop: each effect tick schedules the next two iterations and
  // cleans up its own timer — no timers inside state updaters.
  useEffect(() => {
    if (phase.kind !== "running") return;
    if (phase.iteration >= phase.run.iterations) {
      setPhase({
        kind: "done",
        run: phase.run,
        elapsedMs: performance.now() - phase.startedAt,
      });
      return;
    }
    const timer = window.setTimeout(
      () =>
        setPhase({
          kind: "running",
          run: phase.run,
          iteration: Math.min(phase.iteration + 2, phase.run.iterations),
          startedAt: phase.startedAt,
        }),
      80,
    );
    return () => window.clearTimeout(timer);
  }, [phase]);

  const start = (): void => {
    // 50 iterations × 4,096 amplitudes — the exact run is sub-millisecond;
    // only the reveal is paced so the amplitude amplification is watchable.
    setPhase({ kind: "running", run: runExactGrover12(), iteration: 0, startedAt: performance.now() });
  };

  const p =
    phase.kind === "running"
      ? probabilityAfter(phase.run, phase.iteration)
      : phase.kind === "done"
        ? phase.run.exactSuccessProbability
        : null;

  return (
    <section className="card quantum-panel" aria-label="Grover demo — exact 12-qubit simulation">
      <div className="card-title-row">
        <h2>Grover's algorithm — exact 12-qubit simulation</h2>
        <span className="level-badge normal">simulated — exact statevector</span>
      </div>

      <p className="panel-copy">
        A synthetic Bitcoin <strong>TEST keyspace</strong>: 2^12 = 4,096
        candidates, each mixed by a toy bit-mixer — a stand-in for the SHAPE of
        mnemonic-to-address derivation, not BIP-39/PBKDF2 — to a 12-bit test
        address. One test address is the target; Grover finds the candidate
        that derives to it.
      </p>

      <div className="kv">
        <span className="kv-key">keyspace (synthetic, runtime-local)</span>
        <span className="kv-value mono">2^12 = 4,096 candidates</span>
        <span className="kv-key">target test address</span>
        <span className="kv-value mono">
          {DEFAULT_TARGET.toString(2).padStart(8, "0")} (binary, 12-bit)
        </span>
        <span className="kv-key">qubits</span>
        <span className="kv-value mono">12 — simulated statevector, 4,096 amplitudes</span>
        <span className="kv-key">classical search, expected oracle calls</span>
        <span className="kv-value mono">~{CLASSICAL_EXPECTED_CALLS.toLocaleString("en-US")}</span>
        <span className="kv-key">Grover, optimal oracle calls</span>
        <span className="kv-value mono">50</span>
      </div>

      {phase.kind !== "idle" && p !== null && (
        <div className="grover-meter-block">
          <div className="lane-stats">
            <span>
              {phase.kind === "running"
                ? `iteration ${phase.iteration} of ${phase.run.iterations}`
                : `all ${phase.run.iterations} iterations complete`}
            </span>
            <span>exact success probability: {pct(p)}</span>
          </div>
          <div
            className="lane-progress"
            role="status"
            aria-label="Exact Grover success probability"
          >
            <div className="lane-progress-fill" style={{ width: `${p * 100}%` }} />
          </div>
        </div>
      )}

      {phase.kind === "done" && (
        <>
          <p className="verdict ok panel-copy">
            Exact success probability {phase.run.exactSuccessProbability.toFixed(10)} —
            matching the theoretical sin²((2t+1)·θ) value{" "}
            {phase.run.theoreticalSuccessProbability.toFixed(10)} to 10 decimals.
          </p>
          <p className="verdict ok panel-copy">
            Recovered candidate #{phase.run.classicalPreimages[0]} — verified
            against the exhaustive classical scan of all 4,096 candidates: it
            genuinely derives to the target test address.
          </p>
          <p className="verdict ok panel-copy">
            {phase.run.oracleCalls} oracle calls instead of ~
            {CLASSICAL_EXPECTED_CALLS.toLocaleString("en-US")} — the √N
            speedup, made concrete at toy scale.
          </p>
        </>
      )}

      <div className="start-row">
        <button
          type="button"
          className="btn primary"
          onClick={start}
          aria-label="Run the 12-qubit simulation"
        >
          {phase.kind === "done" ? "Run it again" : "Run the 12-qubit simulation"}
        </button>
        {phase.kind === "done" && (
          <span className="note muted">completed in {Math.round(phase.elapsedMs)} ms, in this browser tab</span>
        )}
      </div>

      <p className="note">
        Honest scale note: this is a <strong>simulated</strong> run — 12
        simulated qubits, 4,096 amplitudes evolved exactly in your browser,
        no sampling, no approximation. Every number shown is the exact
        quantity, computed in front of you; the recovered candidate is
        accepted only because it derives to the target. Simulated qubits are
        not a demonstration of quantum hardware: real Bitcoin keyspaces are
        2^128 or larger, where the same algorithm needs ~2^64 oracle calls —
        astronomically out of reach (About &amp; compliance carries the
        real-scale numbers). Nothing here touches, or could touch, real
        Bitcoin keys or wallets.
      </p>
    </section>
  );
}

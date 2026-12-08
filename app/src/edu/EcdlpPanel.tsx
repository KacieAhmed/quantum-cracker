import { useCallback, useRef, useState } from "react";
import {
  DEFAULT_TOY_CURVE,
  generateKeypair,
  type ToyKeypair,
} from "./toycrypto";
import {
  shorEcdlpAttack,
  type AttackOutcome,
  type RandomBytes,
} from "./shorEcdlp";

type Phase =
  | { kind: "idle" }
  | { kind: "keypair"; keypair: ToyKeypair }
  | { kind: "running"; keypair: ToyKeypair; samples: number; relations: number; startedAt: number }
  | { kind: "solved"; keypair: ToyKeypair; outcome: AttackOutcome; elapsedMs: number }
  /** maxSamples passed with no verified relation — honest failure, retryable. */
  | { kind: "failed"; keypair: ToyKeypair; samples: number }
  | { kind: "error"; message: string };

/** Order-of-magnitude size of secp256k1's subgroup (~10^77.07). */
const SECP256K1_GROUP_LOG10 = 77.07;

/** Samples needed for the winning relation ≈ √(π·q/2); shown after a solve. */
function expectedSamples(curveQ: bigint): number {
  return Math.sqrt(Math.PI / 2) * Math.sqrt(Number(curveQ));
}

/**
 * Log10 of (secp256k1-scale samples ÷ toy-curve samples) — how many orders
 * of magnitude more work the same attack needs on a real curve.
 */
function secpScalingOrdersOfMagnitude(toySamples: number): number {
  const secpSamplesLog10 = SECP256K1_GROUP_LOG10 / 2 + Math.log10(Math.sqrt(Math.PI / 2));
  return secpSamplesLog10 - Math.log10(toySamples);
}

function hex(value: bigint): string {
  return value.toString(16);
}

const MAX_SAMPLES = 50_000_000;

export function EcdlpPanel() {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const runIdRef = useRef(0);

  const randomBytes = useCallback<RandomBytes>((count) => {
    const bytes = new Uint8Array(count);
    crypto.getRandomValues(bytes);
    return bytes;
  }, []);

  const generate = (): void => {
    setPhase({ kind: "keypair", keypair: generateKeypair(DEFAULT_TOY_CURVE, randomBytes) });
  };

  /** Drive the attack generator in macrotask batches so React can repaint. */
  const attack = (keypair: ToyKeypair): void => {
    const runId = ++runIdRef.current;
    const startedAt = performance.now();
    setPhase({ kind: "running", keypair, samples: 0, relations: 0, startedAt });
    const iterator = shorEcdlpAttack(
      { curve: DEFAULT_TOY_CURVE, Q: keypair.Q, maxSamples: MAX_SAMPLES },
      randomBytes,
    );
    const step = (): void => {
      if (runIdRef.current !== runId) return; // a newer run (or reset) superseded this one
      const next = iterator.next();
      if (next.done === true) {
        const elapsedMs = performance.now() - startedAt;
        setPhase(
          next.value.verified
            ? { kind: "solved", keypair, outcome: next.value, elapsedMs }
            : { kind: "failed", keypair, samples: next.value.samples },
        );
        return;
      }
      setPhase({
        kind: "running",
        keypair,
        samples: next.value.samples,
        relations: next.value.relations,
        startedAt,
      });
      setTimeout(step, 0);
    };
    setTimeout(step, 0);
  };

  const reset = (): void => {
    runIdRef.current += 1;
    setPhase({ kind: "idle" });
  };

  const running = phase.kind === "running";

  return (
    <section className="card ecdlp-panel" aria-label="Toy-curve ECDLP — Shor-style attack demo">
      <div className="card-title-row">
        <h2>Toy-curve ECDLP — the quantum threat, demonstrated honestly</h2>
        <span className="level-badge normal">
          {running ? "running — classical simulation" : "classical simulation"}
        </span>
      </div>

      <p className="verdict bad panel-copy">
        This toy curve is breakable BY DESIGN: a ~32-bit prime field, so the
        full discrete-log attack finishes in seconds in this tab. It shows the
        mechanism Shor's algorithm applies to elliptic-curve cryptography — on
        a curve chosen to be broken. Real curves are astronomically out of
        reach, and no real Bitcoin is involved anywhere in this panel.
      </p>

      <div className="kv">
        <span className="kv-key">curve</span>
        <span className="kv-value mono">
          y² = x³ + 7 over F_p, p = 2^32 + 79 = {DEFAULT_TOY_CURVE.p.toString()} (prime)
        </span>
        <span className="kv-key">base point G</span>
        <span className="kv-value mono">
          ({DEFAULT_TOY_CURVE.gx.toString()}, {DEFAULT_TOY_CURVE.gy.toString()})
        </span>
        <span className="kv-key">subgroup order q (≈ 2^31)</span>
        <span className="kv-value mono">{DEFAULT_TOY_CURVE.q.toLocaleString("en-US")}</span>
      </div>

      {phase.kind === "idle" && (
        <div className="start-row">
          <button type="button" className="btn primary" onClick={generate}>
            Generate a fresh toy keypair
          </button>
        </div>
      )}

      {phase.kind !== "idle" && phase.kind !== "error" && (
        <div className="kv">
          <span className="kv-key">toy private key d (fresh, random)</span>
          <span className="kv-value mono">{hex(phase.keypair.d)}</span>
          <span className="kv-key">toy public key Q = d·G</span>
          <span className="kv-value mono">
            ({phase.keypair.Q[0].toString()}, {phase.keypair.Q[1].toString()})
          </span>
        </div>
      )}

      {(phase.kind === "keypair" || phase.kind === "failed") && (
        <div className="start-row">
          <button
            type="button"
            className="btn primary"
            onClick={() => attack(phase.keypair)}
          >
            {phase.kind === "failed" ? "Retry the attack" : "Run the Shor-style attack"}
          </button>
          <button type="button" className="btn subtle" onClick={reset}>
            New keypair
          </button>
        </div>
      )}

      {phase.kind === "running" && (
        <>
          <div className="kv">
            <span className="kv-key">samples drawn</span>
            <span className="kv-value mono">{phase.samples.toLocaleString("en-US")}</span>
            <span className="kv-key">period relations found</span>
            <span className="kv-value mono">{phase.relations.toLocaleString("en-US")}</span>
          </div>
          <p className="note">
            Simulating what the quantum circuit's QFT would sample: random
            pairs (u, v) are mapped to u·G + v·Q; when two pairs land on the
            same point, their difference is a period relation c₁ + c₂·d ≡ 0
            (mod q) that pins d down.
          </p>
        </>
      )}

      {phase.kind === "solved" && (
        <>
          <p className="verdict ok the-catch">
            Private key recovered and verified (candidate·G = Q):{" "}
            <span className="mono">{hex(phase.outcome.candidate)}</span>
            {phase.outcome.candidate === phase.keypair.d ? " — equals the generated d." : ""}
          </p>
          <div className="kv">
            <span className="kv-key">samples needed</span>
            <span className="kv-value mono">
              {phase.outcome.samples.toLocaleString("en-US")} (expected ≈{" "}
              {Math.round(expectedSamples(DEFAULT_TOY_CURVE.q)).toLocaleString("en-US")})
            </span>
            <span className="kv-key">wall-clock in this tab</span>
            <span className="kv-value mono">
              {(phase.elapsedMs / 1000).toFixed(2)} s
            </span>
          </div>
          <p className="note">
            The scaling is the lesson. This curve's subgroup is ≈ 2^31 and the
            attack needed {phase.outcome.samples.toLocaleString("en-US")} samples.
            secp256k1's subgroup is ~10^77 (2^128 work minimum): the same
            attack would need ~10^38 relations — about
            {" "}{Math.round(secpScalingOrdersOfMagnitude(phase.outcome.samples)).toLocaleString("en-US")}
            {" "}orders of magnitude more work than this tab just did — plus a
            fault-tolerant quantum computer no one can build. Breaking the toy
            curve here says nothing about real keys: it demonstrates the
            mechanism, not a capability.
          </p>
        </>
      )}

      {phase.kind === "failed" && (
        <p className="note bad-note">
          No verified relation in {phase.samples.toLocaleString("en-US")} samples —
          the attack gives up honestly rather than guessing. Retry uses a fresh
          sampling stream.
        </p>
      )}

      {phase.kind === "error" && (
        <p className="note bad-note">{phase.message}</p>
      )}

      <p className="note muted">
        Honest-labeling note: this is a CLASSICAL simulation of the measurement
        outcomes of a Shor-style period-finding circuit (the same approach as
        the classical toy-Grover simulator in quantum/grover) — no qubit runs
        anywhere in this app. Everything shown lives on the toy curve; the
        recovered key opens no wallet, real or synthetic.
      </p>
    </section>
  );
}

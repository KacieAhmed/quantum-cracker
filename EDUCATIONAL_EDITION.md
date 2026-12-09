# Quantum Search Demo — Educational Edition

A personal educational project by Kacie Ahmed. Not affiliated with any
employer. A separate build/config variant of the same codebase as the main
demo — chosen so the main demo build is unaffected in behavior.

## Scope (compliance)

- Synthetic keys and toy curves only. The Grover panel searches a
  4,096-candidate synthetic Bitcoin TEST keyspace; the toy ECDLP curve is a
  ~32-bit field, broken by design.
- This edition cannot and does not touch real Bitcoin addresses, keys, or
  funds, and does not demonstrate any ability to compromise actual Bitcoin
  keys or wallets.
- One fixed demo: no chain or mode toggles, no target picker, no search
  machinery, and no input of any kind — no address field, no seed phrase,
  no private key. The full cracker edition's lottery-style phrase search is
  not part of this build. The server-side edition gates (EDITION=educational)
  still refuse pre-seed runs, custom-wallet requests, non-corpus targets,
  /validate, and /derive; the P2PK dataset and discovery watchlist are never
  loaded.
- The real-scale infeasibility numbers (2^128 phrase space, ~2^64 oracle
  calls under Grover, ~10^28-year expected waits) live on the About &
  compliance view.

## In-app

- Persistent top banner: "Personal educational project — not affiliated
  with any employer."
- Centerpiece: Grover's algorithm over the TEST keyspace — an exact 12-qubit
  statevector simulation (4,096 amplitudes, deterministic, no sampling) run
  in the browser. 50 optimal iterations reach an exact success probability
  of 0.9999453461, matching the theoretical sin²((2t+1)·θ) value to 10
  decimals: ~50 oracle calls instead of the ~2,048 a classical search needs
  on average. The TypeScript port is pinned by tests to the validated
  Python/Qiskit benchmark from `quantum/grover`.
- The toy-curve ECDLP panel: a Shor-style attack — a classical simulation of
  quantum period-finding's measurement outcomes — against a fresh toy
  keypair, with the recovered key verified against the public key and honest
  scaling notes (real curves: ~10^38 relations, astronomically out of reach).
- An About & compliance view states the scope in plain language.

The whole edition is local computation and needs no API server; the API's
edition-gated refusals remain in place for the shared backend.

## Build

```bash
# Educational Edition bundle → app/dist-edu/
cd app && npm run build:educational

# Main demo bundle → app/dist/ (unchanged command, unchanged behavior)
cd app && npm run build
```

## Tests

App: `cd app && npm run test` — includes the `src/edu` suite: the Grover port
pins (ground truth M=1 preimage 278, t_opt=50, exact probability
0.9999453461, per-iteration agreement with the closed form), toy-curve group
law and attack recovery tests, compliance-copy pins, no-toggles/no-input/
no-lottery pins for the main view, and an employer-name scrub.
API: `cd api && npm run test` (`test/edition.test.ts`: every refused surface
403s under the educational edition; demo behavior paired-pins unchanged).
Rust gates are untouched by this variant: `cargo fmt --check`,
`cargo clippy --all-targets -- -D warnings`, `cargo test`.

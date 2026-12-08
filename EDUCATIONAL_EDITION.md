# Quantum Cracker — Educational Edition

A personal educational project by Kacie Ahmed. Not affiliated with any
employer. This is a separate build/config variant of the same codebase as the
main demo — chosen so the main demo build is unaffected in behavior.

## Scope (compliance)

- Synthetic keys and toy curves only. The bundled demo wallets are throwaway
  test vectors that never held real funds; the toy ECDLP curve is a ~32-bit
  field, broken by design.
- This edition cannot and does not touch real Bitcoin addresses, keys, or
  funds, and does not demonstrate any ability to compromise actual Bitcoin
  keys or wallets.
- Removed from this build: the Satoshi-era P2PK dataset / pre-seed mode, the
  rich-list / discovery watchlist (never loaded), the own-wallet flow (no
  seed phrases or private keys), freeform address entry, and the /validate
  and /derive endpoints. The API refuses these at the route layer under
  `EDITION=educational`.
- All honest infeasibility disclosures are kept: the 2^128 work factor, the
  toy Grover mode as a classical emulation, match-by-derivation-only claims,
  consent gates, and odds disclosures.

## Build

```bash
# Educational Edition bundle → app/dist-edu/
cd app && npm run build:educational

# Main demo bundle → app/dist/ (unchanged command, unchanged behavior)
cd app && npm run build
```

The API serves the educational scope with `EDITION=educational` (`api/src/main.ts`);
the default is the unchanged demo edition.

## In-app

- Persistent top banner: "Personal educational project — not affiliated with
  any employer."
- An About & compliance view states the scope in plain language.
- A toy-curve ECDLP panel runs a Shor-style attack — a classical simulation
  of quantum period-finding's measurement outcomes — against a fresh toy
  keypair, with the recovered key verified against the public key and honest
  scaling notes (real curves: ~10^38 relations, astronomically out of reach;
  no real Bitcoin involved).

## Tests

App: `cd app && npm run test` (includes the `src/edu` suite: toy-curve group
law, attack recovery on the shipped curve, compliance copy pins, an
employer-name scrub over the edu source, and no-text-input checks).
API: `cd api && npm run test` (includes `test/edition.test.ts`: every refused
surface 403s under the educational edition, demo behavior paired-pins
unchanged). Rust gates unchanged by this variant: `cargo fmt --check`,
`cargo clippy --all-targets -- -D warnings`, `cargo test`.

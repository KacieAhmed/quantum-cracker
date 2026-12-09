/**
 * Educational Edition copy — every Legal-condition string in one auditable
 * place. The four conditions: personal educational framing; synthetic keys
 * and toy curves only; no suggestion of any demonstrated ability to
 * compromise actual Bitcoin keys or wallets; and no commentary on any
 * employer or its security posture (none appears anywhere in this build).
 */

/** In-app name for this edition (header and build output). */
export const EDITION_TITLE = "Quantum Search Demo — Educational Edition";

/** Persistent top banner — always rendered, every view. */
export const EDITION_BANNER =
  "Personal educational project — not affiliated with any employer.";

export const EDITION_SUBTITLE =
  "One fixed quantum demo on a synthetic Bitcoin TEST keyspace — no toggles, nothing to enter, nothing real to find. Synthetic keys and toy curves only.";

/** The About/Compliance page: scope stated in plain language. */
export const COMPLIANCE_SECTIONS: ReadonlyArray<{
  heading: string;
  paragraphs: readonly string[];
}> = [
  {
    heading: "What this is",
    paragraphs: [
      "Quantum Search Demo — Educational Edition is a personal educational project by Kacie Ahmed. It is not affiliated with any employer, and it speaks only for the author.",
      "Everything here runs on synthetic keys and toy curves only: the Grover panel searches a 4,096-candidate synthetic Bitcoin TEST keyspace with an exact 12-qubit statevector simulation, and the toy curve in the ECDLP panel is a ~32-bit field chosen so that it is broken BY DESIGN in seconds.",
    ],
  },
  {
    heading: "What this cannot do",
    paragraphs: [
      "This edition cannot and does not touch real Bitcoin addresses, keys, or funds. It does not demonstrate any ability to compromise actual Bitcoin keys or wallets — none exists here, and none is claimed.",
      "There is nothing to enter: no address field, no seed phrase, no private key — the edition has no input surfaces at all. The full cracker edition's search machinery is not part of this build: no demo-wallet picker, no lottery draws, no start-search flow. The server-side edition gates refuse pre-seed runs, custom-wallet requests, non-corpus targets, and the validation and derivation endpoints; the Satoshi-era P2PK dataset and the rich-list or discovery watchlists are never loaded here.",
    ],
  },
  {
    heading: "Real-scale numbers, stated honestly",
    paragraphs: [
      "For the real scale: a 12-word BIP-39 phrase space has 2^128 ≈ 3.4×10^38 checksum-valid phrases. Grover's algorithm would square-root that — ~2^64 oracle calls — but each oracle call is a costly reversible PBKDF2→address circuit, and no machine that could run them exists. At any conceivable pace the expected wait is ~10^28 years: real Bitcoin keys and wallets are unreachable, classically and quantumly. That honest impossibility IS the lesson.",
    ],
  },
  {
    heading: "What the Grover panel shows",
    paragraphs: [
      "A simulated 12-qubit run: 4,096 candidates, each mixed by a toy bit-mixer (a stand-in for the SHAPE of mnemonic-to-address derivation, not BIP-39/PBKDF2) to a 12-bit test address, with one target test address. The run applies 50 Grover iterations — the optimum for 4,096 candidates — and reaches an exact success probability of 0.9999453461, matching the theoretical sin²((2t+1)·θ) value to 10 decimals.",
      "That is the √N speedup made concrete: ~50 oracle calls instead of the ~2,048 a classical search needs on average. Every number shown is exact — the full statevector is evolved in the browser with no sampling and no approximation, and the recovered candidate is accepted only because it verifiably derives to the target.",
      "Simulated qubits are not a demonstration of quantum hardware. The same circuit at the real 2^128 phrase scale needs ~2^64 oracle calls — astronomically out of reach. No real Bitcoin is involved at any point.",
    ],
  },
  {
    heading: "What the toy ECDLP panel shows",
    paragraphs: [
      "The Shor-style attack in the ECDLP panel is a classical simulation: it reproduces the measurement outcomes a quantum period-finding circuit would sample, on a toy curve that is breakable by design. It illustrates the MECHANISM of the quantum threat to EC cryptography.",
      "Real curves are astronomically out of reach. secp256k1's subgroup has ~2^256 points; the same attack needs ~10^38 verified relations and a fault-tolerant quantum computer far beyond anything built. No real Bitcoin is involved at any point in this demo.",
    ],
  },
  {
    heading: "Honest-limit disclosures kept",
    paragraphs: [
      "The 2^128 work factor applies to every real-scale search (see the real-scale numbers above). Both panels are classical simulations — no qubits run anywhere in this edition. A recovered candidate or key is only ever claimed by derivation or public-key verification, never by assertion. Every displayed quantity is computed in front of you, exactly.",
    ],
  },
];

/** Footer for the educational build. */
export const EDITION_FOOTER_NOTE =
  "Educational Edition: a personal educational project. A synthetic TEST keyspace and toy curves only — nothing here touches real Bitcoin. All computation is local to your browser.";

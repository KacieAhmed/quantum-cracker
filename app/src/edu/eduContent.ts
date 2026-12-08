/**
 * Educational Edition copy — every Legal-condition string in one auditable
 * place. The four conditions: personal educational framing; synthetic keys
 * and toy curves only; no suggestion of any demonstrated ability to
 * compromise actual Bitcoin keys or wallets; and no commentary on any
 * employer or its security posture (none appears anywhere in this build).
 */

/** In-app name for this edition (header and build output). */
export const EDITION_TITLE = "Quantum Cracker — Educational Edition";

/** Persistent top banner — always rendered, every view. */
export const EDITION_BANNER =
  "Personal educational project — not affiliated with any employer.";

export const EDITION_SUBTITLE =
  "Synthetic keys and toy curves only. Real Bitcoin addresses, keys, and funds are unreachable by construction — this edition cannot accept them.";

/** The About/Compliance page: scope stated in plain language. */
export const COMPLIANCE_SECTIONS: ReadonlyArray<{
  heading: string;
  paragraphs: readonly string[];
}> = [
  {
    heading: "What this is",
    paragraphs: [
      "Quantum Cracker — Educational Edition is a personal educational project by Kacie Ahmed. It is not affiliated with any employer, and it speaks only for the author.",
      "Everything in this edition runs on synthetic keys and toy curves only. The bundled demo wallets are throwaway test vectors generated for this project and never held real funds; the toy curve in the ECDLP panel is a ~32-bit field chosen so that it is broken BY DESIGN in seconds.",
    ],
  },
  {
    heading: "What this cannot do",
    paragraphs: [
      "This edition cannot and does not touch real Bitcoin addresses, keys, or funds. It does not demonstrate any ability to compromise actual Bitcoin keys or wallets — none exists here, and none is claimed.",
      "There is no way to enter an address in this edition. Targets come exclusively from the bundled synthetic demo corpus, and the server refuses any other target. Seed-phrase entry, raw private keys, the Satoshi-era P2PK dataset, and rich-list or discovery watchlists are all removed from this build.",
      "Every search run is a lottery over all checksum-valid 12-word BIP-39 phrases — 2^128 ≈ 3.4×10^38 of them. The odds are disclosed before you start, and a match is claimed only when a tested phrase genuinely derives the target address. At the demo's pace the expected wait for any specific phrase is ~10^28 years: that honest impossibility IS the lesson.",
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
    heading: "Honest-limit disclosures kept from the main demo",
    paragraphs: [
      "The 2^128 work factor applies to every phrase lottery. The toy Grover mode remains a classical emulation — nothing quantum runs. A match is only ever claimed by derivation equality, never by assertion. Consent gates and odds disclosures appear before every run.",
    ],
  },
];

/** Footer for the educational build. */
export const EDITION_FOOTER_NOTE =
  "Educational Edition: a personal educational project. Synthetic keys and toy curves only — this build cannot accept real addresses or keys, and touches no real Bitcoin. All derivation is local.";

/** Why the corpus picker replaces the address input. */
export const EDU_CORPUS_NOTE =
  "The Educational Edition has no address input: the only targets are the bundled synthetic demo wallets (throwaway test vectors that never held funds). Pick one below; the server refuses anything else.";

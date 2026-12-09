/**
 * Legal-condition pins for the Educational Edition (narrowed scope):
 *  1. the personal-educational banner and compliance copy render;
 *  2. the compliance page states the scope in plain language and carries
 *     the real-scale infeasibility numbers (2^128, expected wait);
 *  3. the main view is one fixed demo — NO chain/mode toggles, NO search
 *     machinery, no input of any kind;
 *  4. the Grover centerpiece renders with the honest framing;
 *  5. zero occurrences of the employer's name anywhere in the edu source.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  COMPLIANCE_SECTIONS,
  EDITION_BANNER,
  EDITION_TITLE,
} from "./eduContent";
import { CompliancePage } from "./CompliancePage";
import EduApp from "./EduApp";

const EDU_DIR = path.dirname(fileURLToPath(import.meta.url));

function complianceHtml(): string {
  return renderToStaticMarkup(<CompliancePage />);
}

function eduAppHtml(): string {
  // Server render: effects (the Grover reveal loop) never fire — this
  // exercises the idle layout: banner, header, nav, both demo panels.
  return renderToStaticMarkup(<EduApp />);
}

describe("edition identity", () => {
  it("names the app 'Quantum Search Demo — Educational Edition'", () => {
    expect(EDITION_TITLE).toBe("Quantum Search Demo — Educational Edition");
  });

  it("renders the persistent personal-educational banner in every view", () => {
    expect(EDITION_BANNER).toContain("Personal educational project");
    expect(EDITION_BANNER).toContain("not affiliated with any employer");
    expect(eduAppHtml()).toContain("Personal educational project");
  });
});

describe("compliance copy", () => {
  it("renders the About/Compliance page with all sections", () => {
    const html = complianceHtml();
    expect(html).toContain("About &amp; compliance");
    for (const section of COMPLIANCE_SECTIONS) {
      expect(html).toContain(section.heading);
    }
  });

  it("states the plain-language scope: synthetic only, no real Bitcoin", () => {
    const html = complianceHtml();
    expect(html).toContain("synthetic keys and toy curves only");
    expect(html).toContain("cannot and does not touch real Bitcoin addresses, keys, or funds");
  });

  it("disclaims any demonstrated ability against actual Bitcoin keys", () => {
    const html = complianceHtml();
    expect(html).toContain(
      "does not demonstrate any ability to compromise actual Bitcoin keys or wallets",
    );
  });

  it("carries the real-scale infeasibility disclosures (moved out of the main view)", () => {
    const html = complianceHtml();
    expect(html).toContain("2^128");
    expect(html).toContain("~2^64 oracle calls");
    expect(html).toContain("~10^28 years");
  });
});

describe("the main view is one fixed demo", () => {
  it("has no chain or mode toggles — nothing to switch", () => {
    const html = eduAppHtml();
    expect(html).not.toContain('aria-label="Chain"');
    expect(html).not.toContain('aria-label="Mode"');
  });

  it("has no search machinery — no picker, no lottery, no start-search flow", () => {
    const html = eduAppHtml();
    expect(html).not.toContain("Start search");
    expect(html).not.toContain("lottery");
    expect(html).not.toContain("draws/sec");
  });

  it("keeps the lottery framing out of the main view — real-scale numbers live on the compliance page", () => {
    const html = eduAppHtml();
    // A one-clause honest scale note is fine; the phrase-space lottery
    // framing (full odds table, checksum-valid counts) is not.
    expect(html).not.toContain("3.4×10^38");
    expect(html).not.toContain("checksum-valid");
    expect(complianceHtml()).toContain("2^128 ≈ 3.4×10^38");
  });

  it("renders no input of any kind", () => {
    expect(eduAppHtml()).not.toContain("<input");
  });

  it("the removed corpus-picker component no longer exists in this build", () => {
    expect(readdirSync(EDU_DIR)).not.toContain("EduCorpusPanel.tsx");
  });
});

describe("the Grover centerpiece", () => {
  it("presents the Bitcoin TEST keyspace and the exact simulation honestly", () => {
    const html = eduAppHtml();
    expect(html).toContain("Grover");
    expect(html).toContain("TEST keyspace");
    expect(html).toContain("4,096 candidates");
    expect(html).toContain("simulated statevector, 4,096 amplitudes");
  });

  it("offers exactly one run button and no other controls", () => {
    const html = eduAppHtml();
    expect(html).toContain('aria-label="Run the 12-qubit simulation"');
    expect(html).not.toContain('aria-label="Mode"');
  });
});

describe("employer-name scrub (Legal condition 4)", () => {
  it("contains zero occurrences of the employer's name in the edu source", () => {
    // Split so this assertion's own source doesn't contain the name and
    // self-match (the scan includes this file).
    const employerName = new RegExp("[m]onad", "i");
    const offenders: string[] = [];
    for (const file of readdirSync(EDU_DIR)) {
      if (!/\.(tsx?|css)$/.test(file)) continue;
      const text = readFileSync(path.join(EDU_DIR, file), "utf8");
      if (employerName.test(text)) offenders.push(file);
    }
    expect(offenders).toEqual([]);
  });
});

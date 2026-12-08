/**
 * Legal-condition pins for the Educational Edition:
 *  1. the personal-educational banner and compliance copy render;
 *  2. the compliance page states the scope in plain language (synthetic
 *     keys and toy curves only; no real Bitcoin touched; no demonstrated
 *     ability to compromise actual Bitcoin keys or wallets);
 *  3. the educational build excludes real-address entry (no text input
 *     for targets, no pre-seed mode);
 *  4. zero occurrences of the employer's name anywhere in the edu source.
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
  // Server render: effects (API fetches, the WebSocket) never fire — this
  // exercises the pre-run layout: banner, header, picker, disclosures, panel.
  return renderToStaticMarkup(<EduApp />);
}

describe("edition identity", () => {
  it("names the app 'Quantum Cracker — Educational Edition'", () => {
    expect(EDITION_TITLE).toBe("Quantum Cracker — Educational Edition");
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
    // Static markup escapes the ampersand in the heading.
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

  it("keeps the honest infeasibility disclosures (2^128 work factor)", () => {
    const html = complianceHtml();
    expect(html).toContain("2^128");
    expect(html).toContain("classical simulation");
  });

  it("labels the toy curve breakable BY DESIGN and the panel classical", () => {
    const html = eduAppHtml();
    expect(html).toContain("breakable BY DESIGN");
    expect(html).toContain("classical simulation");
  });
});

describe("educational build excludes real-address entry", () => {
  it("renders no text input — the only target source is the corpus picker", () => {
    expect(eduAppHtml()).not.toContain("<input");
  });

  it("offers only classic/quantum modes — pre-seed does not exist in this build", () => {
    const shell = readFileSync(path.join(EDU_DIR, "EduApp.tsx"), "utf8");
    expect(shell).toContain('"classic", "quantum"');
    expect(shell).not.toContain('"preseed"');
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

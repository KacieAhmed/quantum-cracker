import { useState } from "react";
import { Header } from "../components/Header";
import { EcdlpPanel } from "./EcdlpPanel";
import { Grover12Panel } from "./Grover12Panel";
import { CompliancePage } from "./CompliancePage";
import {
  EDITION_BANNER,
  EDITION_FOOTER_NOTE,
  EDITION_SUBTITLE,
  EDITION_TITLE,
} from "./eduContent";

type EduView = "demo" | "about";

/**
 * The Educational Edition app shell: a single fixed demo, no toggles, no
 * targets to choose, no search machinery — the whole edition is local
 * computation (the exact 12-qubit Grover simulation and the toy-curve ECDLP
 * attack) and needs no API. There is nothing to enter and nothing real to
 * find; that absence IS the compliance story.
 */
export default function EduApp() {
  const [view, setView] = useState<EduView>("demo");

  return (
    <>
      <div className="edition-banner" role="note" aria-label="Edition banner">
        {EDITION_BANNER}
      </div>
      <Header
        title={EDITION_TITLE}
        subtitle={EDITION_SUBTITLE}
        toggles={false}
      />
      <nav className="edu-view-switch" aria-label="View">
        <button
          type="button"
          className={view === "demo" ? "mode-btn active" : "mode-btn"}
          onClick={() => setView("demo")}
          aria-pressed={view === "demo"}
        >
          The demos
        </button>
        <button
          type="button"
          className={view === "about" ? "mode-btn active" : "mode-btn"}
          onClick={() => setView("about")}
          aria-pressed={view === "about"}
        >
          About &amp; compliance
        </button>
      </nav>
      <main>
        {view === "about" ? (
          <CompliancePage />
        ) : (
          <>
            <Grover12Panel />
            <EcdlpPanel />
          </>
        )}
      </main>
      <footer>
        <p className="note">{EDITION_FOOTER_NOTE}</p>
      </footer>
    </>
  );
}

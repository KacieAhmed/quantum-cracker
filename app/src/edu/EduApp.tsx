import { useEffect, useRef, useState } from "react";
import { ApiError, cancelFailureMessage, cancelRun, getCorpus, getSystem, startCrack } from "../api";
import { LOTTERY_ODDS_NOTE, TICKER_LIMIT } from "../constants";
import type { Chain, CorpusDoc, Mode } from "../types";
import { useRunFeed } from "../useRunFeed";
import { Header } from "../components/Header";
import { StatsBar } from "../components/StatsBar";
import { LaneGrid } from "../components/LaneGrid";
import { Ticker } from "../components/Ticker";
import { ResultPanel } from "../components/ResultPanel";
import { Infeasibility } from "../components/Infeasibility";
import { QuantumPanel } from "../components/QuantumPanel";
import { EduCorpusPanel } from "./EduCorpusPanel";
import { EcdlpPanel } from "./EcdlpPanel";
import { CompliancePage } from "./CompliancePage";
import {
  EDITION_BANNER,
  EDITION_FOOTER_NOTE,
  EDITION_SUBTITLE,
  EDITION_TITLE,
} from "./eduContent";

/** Educational Edition modes: pre-seed does not exist in this build. */
const EDU_MODES: readonly Mode[] = ["classic", "quantum"];

type EduView = "demo" | "about";

/**
 * The Educational Edition app shell. Structurally parallel to the demo App,
 * with the real-address surface removed: no address input, no own-wallet
 * flow, no pre-seed mode, no worker slider (every run is a disclosed
 * one-lane lottery). Targets come only from the bundled synthetic corpus.
 */
export default function EduApp() {
  const [view, setView] = useState<EduView>("demo");
  const [chain, setChain] = useState<Chain>("bitcoin");
  const [mode, setMode] = useState<Mode>("classic");
  const [address, setAddress] = useState("");
  const [systemError, setSystemError] = useState<string | null>(null);
  const [corpus, setCorpus] = useState<CorpusDoc | null>(null);
  const [corpusError, setCorpusError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [tickerPhrases, setTickerPhrases] = useState<string[]>([]);

  const ui = useRunFeed();
  const report = ui.report;
  const pinnedEntry = ui.pinnedEntry;
  const running = report?.status === "running";
  // Lottery runs have no finishable keyspace: coverage fractions and ETAs
  // are meaningless and never shown.
  const lotteryRun = report?.searchKind === "lottery";

  // Machine capabilities + bundled corpus, loaded once. The /system fetch
  // doubles as the API-liveness probe: a failure blocks the start button.
  useEffect(() => {
    let disposed = false;
    getSystem()
      .then(() => {
        if (!disposed) setSystemError(null);
      })
      .catch((err: unknown) => {
        if (!disposed) setSystemError(err instanceof ApiError ? err.message : String(err));
      });
    getCorpus()
      .then((c) => {
        if (!disposed) setCorpus(c);
      })
      .catch((err: unknown) => {
        if (!disposed) setCorpusError(err instanceof ApiError ? err.message : String(err));
      });
    return () => {
      disposed = true;
    };
  }, []);

  // Ticker: accumulate frontier phrases per snapshot, reset on a new run.
  const lastRunIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!report) return;
    if (lastRunIdRef.current !== report.runId) {
      lastRunIdRef.current = report.runId;
      setTickerPhrases([]);
    }
    const frontier = report.lanes
      .map((lane) => lane.frontierPhrase)
      .filter((p): p is string => p !== null)
      .reverse();
    if (frontier.length > 0) {
      setTickerPhrases((prev) => [...frontier, ...prev].slice(0, TICKER_LIMIT));
    }
  }, [report]);

  const start = async (): Promise<void> => {
    setStartError(null);
    try {
      // The only run shape in this edition: a consented, disclosed lottery
      // against a synthetic corpus address. probe:true is the user's
      // informed consent to the odds shown right above the button.
      await startCrack({ chain, mode, address: address.trim(), probe: true });
      lastRunIdRef.current = null;
      setTickerPhrases([]);
    } catch (err) {
      setStartError(err instanceof ApiError ? err.message : String(err));
    }
  };

  const cancel = async (): Promise<void> => {
    if (!report) return;
    try {
      await cancelRun(report.runId);
      setStartError(null);
    } catch (err) {
      setStartError(cancelFailureMessage(err));
    }
  };

  const canStart = !running && systemError === null && address.trim() !== "";

  return (
    <>
      <div className="edition-banner" role="note" aria-label="Edition banner">
        {EDITION_BANNER}
      </div>
      <Header
        chain={chain}
        mode={mode}
        onChain={setChain}
        onMode={setMode}
        modes={EDU_MODES}
        title={EDITION_TITLE}
        subtitle={EDITION_SUBTITLE}
        disabled={running}
      />
      <nav className="edu-view-switch" aria-label="View">
        <button
          type="button"
          className={view === "demo" ? "mode-btn active" : "mode-btn"}
          onClick={() => setView("demo")}
          aria-pressed={view === "demo"}
        >
          Run the demo
        </button>
        <button
          type="button"
          className={view === "about" ? "mode-btn active" : "mode-btn"}
          onClick={() => setView("about")}
          aria-pressed={view === "about"}
        >
          About & compliance
        </button>
      </nav>
      <main>
        {view === "about" ? (
          <CompliancePage />
        ) : (
          <>
            <div className="config-grid">
              <EduCorpusPanel
                corpus={corpus}
                corpusError={corpusError}
                address={address}
                chain={chain}
                onPickWallet={setAddress}
                disabled={running}
              />
              {mode === "quantum" ? (
                <QuantumPanel pinnedIsUserPhrase={false} />
              ) : (
                <section className="card" aria-label="Run shape">
                  <div className="card-title-row">
                    <h2>How this run works</h2>
                  </div>
                  <p className="note">
                    One random-sampling lane draws ALL 12 words at random over
                    the full checksum-valid phrase space, at a disclosed draw
                    budget. The pinned calibration phrase is tested first
                    (labeled “pinned — not random”), then random draws begin;
                    the run ends at the budget or when you stop it.
                  </p>
                </section>
              )}
            </div>

            <p className="note lottery-disclosure" role="note">
              {LOTTERY_ODDS_NOTE}
            </p>

            <div className="start-row">
              <button type="button" className="btn primary" onClick={start} disabled={!canStart}>
                {mode === "quantum" ? "Start full-space lottery" : "Start search"}
              </button>
              {running && (
                <button type="button" className="btn danger" onClick={cancel}>
                  Cancel run
                </button>
              )}
              {startError !== null && <p className="bad-note">{startError}</p>}
            </div>
            {systemError !== null && (
              <p className="note bad-note">
                API unavailable ({systemError}) — start it with <code>npm run dev</code> in api/.
              </p>
            )}
            {ui.socketError !== null && <p className="note bad-note">{ui.socketError}</p>}

            {report !== null && (
              <>
                <StatsBar
                  derived={report.aggregate?.derived ?? 0}
                  rate={report.aggregate?.derivedPerSec ?? null}
                  fraction={lotteryRun ? 0 : (report.aggregate?.fractionOfKeyspace ?? 0)}
                  eta={lotteryRun ? null : (report.aggregate?.etaSeconds ?? null)}
                  measured={report.aggregate !== null}
                  rateUnit="derivations"
                />
                <LaneGrid lanes={report.lanes} />
                <Ticker
                  phrases={tickerPhrases}
                  matched={report.status === "matched"}
                  pinned={pinnedEntry}
                  variant="phrase"
                />
              </>
            )}

            <ResultPanel ui={ui} chain={chain} />
            {report === null && <Infeasibility />}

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

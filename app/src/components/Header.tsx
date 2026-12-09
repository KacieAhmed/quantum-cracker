import { CHAINS, MODES } from "../api";
import type { Chain, Mode } from "../types";
import { Segmented } from "./Segmented";

interface HeaderProps {
  /** Chain toggle value — required only when the toggle row is rendered. */
  chain?: Chain;
  /** Mode toggle value — required only when the toggle row is rendered. */
  mode?: Mode;
  onChain?: (chain: Chain) => void;
  onMode?: (mode: Mode) => void;
  /** Toggles lock while a run is active — mid-run switching would strand the lanes view. */
  disabled?: boolean;
  /**
   * Edition overrides (Educational Edition only). Defaults keep the demo
   * build's rendered header byte-identical.
   */
  title?: string;
  subtitle?: string;
  /** Mode toggle options; defaults to every mode the demo build offers. */
  modes?: readonly Mode[];
  /**
   * Render the chain/mode toggle row (default true). The Educational Edition
   * passes false — it has a single fixed demo, no toggles anywhere.
   */
  toggles?: boolean;
}

export function Header({
  chain = "bitcoin",
  mode = "classic",
  onChain = () => {},
  onMode = () => {},
  disabled = false,
  title = "Quantum Cracker",
  subtitle = "Educational demo — bundled keyspaces only. Real wallets are unreachable, classically and quantumly.",
  modes = MODES,
  toggles = true,
}: HeaderProps) {
  return (
    <header className="header">
      <div className="brand">
        <span className="brand-mark">⚛</span>
        <div>
          <h1>{title}</h1>
          <p className="brand-sub">{subtitle}</p>
        </div>
      </div>
      {toggles && (
        <div className="toggles">
          <Segmented
            options={CHAINS}
            value={chain}
            onSelect={onChain}
            disabled={disabled}
            ariaLabel="Chain"
          />
          <Segmented
            options={modes}
            value={mode}
            onSelect={onMode}
            disabled={disabled}
            ariaLabel="Mode"
          />
        </div>
      )}
    </header>
  );
}

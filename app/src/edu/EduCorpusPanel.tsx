import type { CorpusDoc, Chain } from "../types";
import { EDU_CORPUS_NOTE } from "./eduContent";

interface EduCorpusPanelProps {
  corpus: CorpusDoc | null;
  corpusError: string | null;
  /** Address for the current chain, or "" when no wallet is picked. */
  address: string;
  chain: Chain;
  onPickWallet: (address: string) => void;
  disabled: boolean;
}

/**
 * The Educational Edition's ONLY target source: a picker over the bundled
 * synthetic demo wallets. There is no text input anywhere in this panel —
 * typed addresses are structurally unreachable in this build.
 */
export function EduCorpusPanel({
  corpus,
  corpusError,
  address,
  chain,
  onPickWallet,
  disabled,
}: EduCorpusPanelProps) {
  const wallets = corpus?.wallets ?? [];
  const picked = wallets.find(
    (w) =>
      w.addresses.eth.toLowerCase() === address.toLowerCase() ||
      w.addresses.btc_p2pkh.toLowerCase() === address.toLowerCase() ||
      w.addresses.btc_bech32.toLowerCase() === address.toLowerCase(),
  );

  return (
    <section className="card" aria-label="Synthetic demo target">
      <div className="card-title-row">
        <h2>Synthetic demo target</h2>
        {picked !== undefined && <span className="level-badge normal">picked</span>}
      </div>
      {corpusError !== null ? (
        <p className="note bad-note">
          demo corpus unavailable — no target can be picked: {corpusError}
        </p>
      ) : wallets.length === 0 ? (
        <p className="note">loading the bundled synthetic demo wallets…</p>
      ) : (
        <>
          <div className="mode-switch" role="radiogroup" aria-label="Demo wallet">
            {wallets.map((wallet) => {
              const walletAddress =
                chain === "ethereum" ? wallet.addresses.eth : wallet.addresses.btc_p2pkh;
              const active = picked?.id === wallet.id;
              return (
                <button
                  key={wallet.id}
                  type="button"
                  className={active ? "mode-btn active" : "mode-btn"}
                  onClick={() => onPickWallet(walletAddress)}
                  disabled={disabled}
                  aria-pressed={active}
                >
                  {wallet.label}
                </button>
              );
            })}
          </div>
          <p className={`verdict ${picked !== undefined ? "ok" : "pending"}`} role="status">
            {picked === undefined
              ? "pick a synthetic demo wallet to set the target"
              : `✓ target: ${address} (${picked.label}, chain ${chain})`}
          </p>
        </>
      )}
      <p className="note">{EDU_CORPUS_NOTE}</p>
    </section>
  );
}

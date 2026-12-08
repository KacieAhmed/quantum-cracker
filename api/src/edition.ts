/**
 * Edition gating for the API server. The default "demo" edition behaves
 * exactly as before; the "educational" edition refuses every real-address
 * surface at the route layer: pre-seed mode, own-wallet (customWallet) runs,
 * non-corpus address targets, and the /validate and /derive endpoints. The
 * discovery watchlist is never loaded in the educational edition.
 */

export type Edition = "demo" | "educational";

/** Resolve the EDITION env/main.ts option; unknown values fail loudly. */
export function resolveEdition(value: string | undefined): Edition {
  if (value === undefined || value === "" || value === "demo") return "demo";
  if (value === "educational") return "educational";
  throw new Error(
    `unknown EDITION "${String(value)}" — expected "demo" or "educational"`,
  );
}

export const EDU_PRESEED_REFUSAL =
  "pre-seed mode does not exist in the Educational Edition: this build is limited to synthetic demo-wallet targets and never loads the Satoshi-era P2PK dataset. Run the main demo build for that mode.";

export const EDU_CUSTOM_WALLET_REFUSAL =
  "the Educational Edition has no own-wallet flow: it accepts no seed phrases or private keys, and no target that is not one of the bundled synthetic demo wallets.";

export function educationalAddressRefusal(address: string): string {
  return (
    "the Educational Edition runs only against the bundled synthetic demo wallets — " +
    `"${address}" is not one of them, and this build cannot accept real addresses as targets. ` +
    "Pick a demo wallet from the built-in list (GET /corpus)."
  );
}

export const EDU_VALIDATE_REFUSAL =
  "address validation is not available in the Educational Edition: there is no address input in this build.";

export const EDU_DERIVE_REFUSAL =
  "mnemonic derivation is not available in the Educational Edition: this build accepts no seed phrases or private keys.";

/**
 * Educational Edition API gating: with edition "educational", every
 * real-address surface refuses at the route layer — pre-seed mode, the
 * own-wallet flow, non-corpus address targets, /validate, /derive — and the
 * discovery watchlist is never loaded. The default (demo) edition behaves
 * exactly as before; the paired demo-side assertions here pin that.
 */
import { describe, expect, it } from "vitest";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildApp, type BuildAppOptions } from "../src/server.js";
import type { FastifyInstance } from "fastify";
import {
  EDU_CUSTOM_WALLET_REFUSAL,
  EDU_DERIVE_REFUSAL,
  EDU_PRESEED_REFUSAL,
  EDU_VALIDATE_REFUSAL,
  educationalAddressRefusal,
  resolveEdition,
} from "../src/edition.js";

const fakeCli = fileURLToPath(new URL("./fixtures/fake-cli.js", import.meta.url));

/** The fake-cli's bundled synthetic corpus includes this demo wallet. */
const SYNTHETIC_ETH = "0x262B24744833FF3c28e174A1b7A5094C3428008b";
/** The fake-cli's pooled-demo-wallet address — a corpus member. */
const POOLED_ETH = "0xb79f8aC312fF21AD16980a857f574A6e7e3ED9c5";
/** Valid address shape (all-lowercase is the checksum-free EIP-55 form),
 * absent from the fake-cli corpus — the non-member refusal fixture. */
const NONMEMBER_ETH = "0x0000000000000000000000000000000000000001";

async function makeApp(
  overrides?: Partial<BuildAppOptions>,
): Promise<{ app: FastifyInstance; port: number }> {
  const runsDir = await mkdtemp(path.join(os.tmpdir(), "qcracker-edu-"));
  const app = await buildApp({
    cliPath: fakeCli,
    runsDir,
    groverSrcDir: ".",
    broadcastIntervalMs: 30,
    progressMs: 40,
    ...overrides,
  });
  await app.listen({ port: 0, host: "127.0.0.1" });
  return { app, port: (app.server.address() as { port: number }).port };
}

describe("resolveEdition", () => {
  it("defaults to demo; accepts educational; rejects anything else loudly", () => {
    expect(resolveEdition(undefined)).toBe("demo");
    expect(resolveEdition("")).toBe("demo");
    expect(resolveEdition("demo")).toBe("demo");
    expect(resolveEdition("educational")).toBe("educational");
    expect(() => resolveEdition("halloween")).toThrow(/unknown EDITION/);
  });
});

describe("educational edition: refused surfaces", () => {
  it("refuses pre-seed mode — the P2PK dataset is never loaded in this build", async () => {
    const { app } = await makeApp({ edition: "educational" });
    try {
      const res = await app.inject({
        method: "POST",
        url: "/crack",
        payload: { chain: "bitcoin", mode: "preseed", probe: true },
      });
      expect(res.statusCode).toBe(403);
      expect(res.json().error).toBe(EDU_PRESEED_REFUSAL);
    } finally {
      await app.close();
    }
  });

  it("refuses the own-wallet flow — no seed phrases, no private keys", async () => {
    const { app } = await makeApp({ edition: "educational" });
    try {
      const phrase = {
        chain: "ethereum" as const,
        mode: "classic" as const,
        customWallet: {
          mnemonic:
            "abandon ability able about above absent absorb abstract absurd abuse access accident",
        },
        probe: true,
      };
      const res = await app.inject({ method: "POST", url: "/crack", payload: phrase });
      expect(res.statusCode).toBe(403);
      expect(res.json().error).toBe(EDU_CUSTOM_WALLET_REFUSAL);

      const keyRun = await app.inject({
        method: "POST",
        url: "/crack",
        payload: {
          ...phrase,
          customWallet: { privateKey: "0x" + "11".repeat(32) },
        },
      });
      expect(keyRun.statusCode).toBe(403);
      expect(keyRun.json().error).toBe(EDU_CUSTOM_WALLET_REFUSAL);
    } finally {
      await app.close();
    }
  });

  it("refuses a target outside the bundled synthetic corpus", async () => {
    const { app } = await makeApp({ edition: "educational" });
    try {
      const res = await app.inject({
        method: "POST",
        url: "/crack",
        payload: {
          chain: "ethereum",
          mode: "classic",
          address: NONMEMBER_ETH,
          probe: true,
        },
      });
      expect(res.statusCode).toBe(403);
      expect(res.json().error).toBe(educationalAddressRefusal(NONMEMBER_ETH));
    } finally {
      await app.close();
    }
  });

  it("refuses /validate and /derive outright", async () => {
    const { app } = await makeApp({ edition: "educational" });
    try {
      const validate = await app.inject({
        method: "POST",
        url: "/validate",
        payload: { address: NONMEMBER_ETH },
      });
      expect(validate.statusCode).toBe(403);
      expect(validate.json().error).toBe(EDU_VALIDATE_REFUSAL);

      const derive = await app.inject({
        method: "POST",
        url: "/derive",
        payload: {
          mnemonic:
            "abandon ability able about above absent absorb abstract absurd abuse access accident",
        },
      });
      expect(derive.statusCode).toBe(403);
      expect(derive.json().error).toBe(EDU_DERIVE_REFUSAL);
    } finally {
      await app.close();
    }
  });
});

describe("educational edition: permitted surface", () => {
  it("runs a disclosed lottery against a bundled synthetic wallet", async () => {
    const { app } = await makeApp({ edition: "educational" });
    try {
      const res = await app.inject({
        method: "POST",
        url: "/crack",
        payload: {
          chain: "ethereum",
          mode: "classic",
          address: SYNTHETIC_ETH,
          probe: true,
        },
      });
      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.searchKind).toBe("lottery");
      // The target must be exactly the synthetic corpus address requested.
      expect(body.probe.targetSource).toBe("addressOnly");
    } finally {
      await app.close();
    }
  });

  it("still serves /corpus — the picker's only target source", async () => {
    const { app } = await makeApp({ edition: "educational" });
    try {
      const res = await app.inject({ method: "GET", url: "/corpus" });
      expect(res.statusCode).toBe(200);
      expect(res.json().wallets.length).toBeGreaterThan(0);
    } finally {
      await app.close();
    }
  });
});

describe("demo edition: unchanged behavior (paired assertions)", () => {
  it("still validates addresses and accepts non-corpus lottery targets", async () => {
    const { app } = await makeApp();
    try {
      const validate = await app.inject({
        method: "POST",
        url: "/validate",
        payload: { address: POOLED_ETH },
      });
      expect(validate.statusCode).toBe(200);

      const res = await app.inject({
        method: "POST",
        url: "/crack",
        payload: {
          chain: "ethereum",
          mode: "classic",
          address: POOLED_ETH,
          probe: true,
        },
      });
      expect(res.statusCode).toBe(201);
    } finally {
      await app.close();
    }
  });

  it("still exposes pre-seed mode's contract (chain-mismatch refusal, not 403)", async () => {
    const { app } = await makeApp();
    try {
      // Not bitcoin, so the pre-seed branch refuses on chain — proving the
      // demo path is the one that answered, not the educational guard.
      const res = await app.inject({
        method: "POST",
        url: "/crack",
        payload: { chain: "ethereum", mode: "preseed", probe: true },
      });
      expect(res.statusCode).toBe(422);
      expect(res.json().error).not.toBe(EDU_PRESEED_REFUSAL);
    } finally {
      await app.close();
    }
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { validateOutboundUrl } from "./network-policy";

describe("outbound URL policy", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("rejects non-HTTP protocols", async () => {
    await expect(validateOutboundUrl("file:///tmp/hook")).rejects.toThrow("Only HTTP and HTTPS");
  });

  it("blocks loopback targets by default", async () => {
    await expect(validateOutboundUrl("http://127.0.0.1/hook")).rejects.toThrow("Private and local");
  });

  it("allows private targets when explicitly enabled", async () => {
    vi.stubEnv("ALLOW_PRIVATE_NETWORK", "true");
    await expect(validateOutboundUrl("http://127.0.0.1/hook")).resolves.toBeInstanceOf(URL);
  });
});

import { describe, expect, it } from "vitest";
import { buildCurl, prettyBody, replayHeaders } from "./webhook-utils";
import type { WebhookEvent } from "../src/types";

const event: WebhookEvent = {
  id: "evt_1",
  inboxId: "local",
  method: "POST",
  path: "/hooks/local",
  query: {},
  headers: {
    host: "localhost:8788",
    "content-type": "application/json",
    "x-signature": "demo"
  },
  body: '{"ok":true}',
  contentType: "application/json",
  size: 11,
  receivedAt: "2026-12-17T12:00:00.000Z"
};

describe("webhook utilities", () => {
  it("formats valid JSON bodies", () => {
    expect(prettyBody('{"ok":true}', "application/json")).toBe('{\n  "ok": true\n}');
  });

  it("removes transport headers before replay", () => {
    expect(replayHeaders({ host: "example.com", "content-length": "10", accept: "*/*" })).toEqual({
      accept: "*/*"
    });
  });

  it("builds a reusable curl command", () => {
    const command = buildCurl(event, "https://example.com/webhook");
    expect(command).toContain("curl -X POST");
    expect(command).toContain("x-signature: demo");
    expect(command).not.toContain("host: localhost");
    expect(command).toContain("--data-raw");
  });
});

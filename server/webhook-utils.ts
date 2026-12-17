import type { IncomingHttpHeaders } from "node:http";
import type { WebhookEvent } from "../src/types";

const skippedReplayHeaders = new Set([
  "connection",
  "content-length",
  "host",
  "transfer-encoding"
]);

export function normalizeHeaders(headers: IncomingHttpHeaders) {
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.join(", ") : String(value ?? "")
    ])
  );
}

export function replayHeaders(headers: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(headers).filter(([key]) => !skippedReplayHeaders.has(key.toLowerCase()))
  );
}

export function prettyBody(body: string, contentType: string) {
  if (!body) return "";
  if (!contentType.includes("json")) return body;

  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}

function shellQuote(value: string) {
  return `'${value.replaceAll("'", `'"'"'`)}'`;
}

export function buildCurl(event: WebhookEvent, targetUrl: string) {
  const parts = [`curl -X ${event.method}`, shellQuote(targetUrl)];
  const headers = replayHeaders(event.headers);

  for (const [key, value] of Object.entries(headers)) {
    parts.push(`-H ${shellQuote(`${key}: ${value}`)}`);
  }

  if (event.body && !["GET", "HEAD"].includes(event.method)) {
    parts.push(`--data-raw ${shellQuote(event.body)}`);
  }

  return parts.join(" \\\n  ");
}

import express, { type Request } from "express";
import { rateLimit } from "express-rate-limit";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { EventStore } from "./event-store";
import { normalizeHeaders, prettyBody, replayHeaders } from "./webhook-utils";
import { safeFetch } from "./network-policy";
import type { WebhookEvent } from "../src/types";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const inboxId = "local";
const store = new EventStore(join(root, ".data", "events.json"));
const app = express();
app.use(rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: "draft-8", legacyHeaders: false }));

app.use("/api", express.json({ limit: "2mb" }));

function queryObject(request: Request) {
  return Object.fromEntries(
    Object.entries(request.query).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.map(String) : String(value ?? "")
    ])
  );
}

function eventFromRequest(request: Request, body: Buffer): WebhookEvent {
  const headers = normalizeHeaders(request.headers);
  const contentType = headers["content-type"] ?? "text/plain";
  const rawBody = body.toString("utf8");

  return {
    id: crypto.randomUUID(),
    inboxId,
    method: request.method,
    path: request.originalUrl,
    query: queryObject(request),
    headers,
    body: prettyBody(rawBody, contentType),
    contentType,
    size: body.byteLength,
    receivedAt: new Date().toISOString()
  };
}

app.get("/api/state", (request, response) => {
  const host = request.get("host")?.replace(/:\d+$/, ":8788") ?? "localhost:8788";
  response.json({
    inboxId,
    captureUrl: `${request.protocol}://${host}/hooks/${inboxId}`,
    events: store.list()
  });
});

app.delete("/api/events", (_request, response) => {
  store.clear();
  response.status(204).end();
});

app.post("/api/sample", (_request, response) => {
  const sample: WebhookEvent = {
    id: crypto.randomUUID(),
    inboxId,
    method: "POST",
    path: `/hooks/${inboxId}`,
    query: { source: "sample" },
    headers: {
      "content-type": "application/json",
      "user-agent": "Avenor-Sample/1.0",
      "x-webhook-event": "payment.completed",
      "x-request-id": `req_${crypto.randomUUID().slice(0, 8)}`
    },
    body: JSON.stringify(
      {
        event: "payment.completed",
        data: { id: "pay_demo_42", amount: 12990, currency: "TRY" }
      },
      null,
      2
    ),
    contentType: "application/json",
    size: 118,
    receivedAt: new Date().toISOString()
  };
  store.add(sample);
  response.status(201).json(sample);
});

app.post("/api/events/:id/replay", async (request, response) => {
  const event = store.find(request.params.id);
  if (!event) {
    response.status(404).json({ error: "Webhook event not found" });
    return;
  }

  let target: URL;
  try {
    target = new URL(String(request.body?.targetUrl ?? ""));
    if (!["http:", "https:"].includes(target.protocol)) throw new Error("Unsupported protocol");
  } catch {
    response.status(400).json({ error: "Enter a valid HTTP or HTTPS target URL" });
    return;
  }

  const startedAt = Date.now();
  try {
    const result = await safeFetch(target, {
      method: event.method,
      headers: replayHeaders(event.headers),
      body: ["GET", "HEAD"].includes(event.method) ? undefined : event.body,
      signal: AbortSignal.timeout(10_000)
    });
    const responseBody = (await result.text()).slice(0, 10_000);
    response.json({
      status: result.status,
      statusText: result.statusText,
      duration: Date.now() - startedAt,
      body: responseBody
    });
  } catch (error) {
    response.status(502).json({
      error: error instanceof Error ? error.message : "Replay request failed"
    });
  }
});

app.all(
  "/hooks/:inboxId",
  express.raw({ type: () => true, limit: "2mb" }),
  (request, response) => {
    if (request.params.inboxId !== inboxId) {
      response.status(404).json({ error: "Inbox not found" });
      return;
    }

    const body = Buffer.isBuffer(request.body) ? request.body : Buffer.alloc(0);
    const event = store.add(eventFromRequest(request, body));
    response.status(200).json({ received: true, id: event.id });
  }
);

app.use(express.static(join(root, "dist")));
app.get(/^\/(?!api|hooks).*/, (_request, response) => {
  response.sendFile(join(root, "dist", "index.html"));
});

const port = Number(process.env.PORT ?? 8788);
app.listen(port, () => {
  console.log(`Avenor Webhook Lab running on http://localhost:${port}`);
});

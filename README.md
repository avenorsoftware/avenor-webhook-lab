# Avenor Webhook Lab

A local-first inbox for inspecting, replaying, and debugging webhooks. Capture HTTP requests in a clean interface without deploying a temporary endpoint or creating an account.

## Features

- Local webhook URL for any HTTP method
- Live request stream with filtering
- Formatted JSON and raw payload inspection
- Complete request header inspection
- Replay captured events to another endpoint
- Copy any request as a reusable `curl` command
- File-backed local history with zero telemetry
- Responsive interface with no external services

## Quick start

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5174`. The webhook receiver runs on `http://localhost:8788`.

Send a request:

```bash
curl -X POST http://localhost:8788/hooks/local \
  -H 'content-type: application/json' \
  -H 'x-webhook-event: order.created' \
  -d '{"id":"order_42","status":"created"}'
```

## Scripts

- `pnpm dev` — run the interface and webhook receiver
- `pnpm build` — type-check and build the frontend
- `pnpm test` — run utility tests
- `pnpm server` — run the webhook receiver only

## Data and privacy

Captured requests are stored in `.data/events.json` on your computer. The project includes no analytics, hosted database, or account system. Clearing the inbox removes the locally stored events.

## Roadmap

- Multiple named inboxes
- Signature verification helpers
- WebSocket-powered live updates
- Export and import sessions
- Docker image
- Optional public tunnel integration

## License

MIT

Built by [Avenor Software](https://avenorsoftware.com.tr).

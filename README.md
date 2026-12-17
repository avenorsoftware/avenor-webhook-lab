# Avenor Webhook Lab

[![CI](https://github.com/avenorsoftware/avenor-webhook-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/avenorsoftware/avenor-webhook-lab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-315ed8.svg)](LICENSE)
[![Local first](https://img.shields.io/badge/local--first-no%20account-25a66a.svg)](#data-and-privacy)

A local-first inbox for capturing, inspecting, and replaying webhooks. Debug real HTTP requests without deploying a temporary endpoint, creating an account, or sending payload history to a hosted dashboard.

![Avenor Webhook Lab inspector](docs/images/webhook-lab-overview.png)

<details>
<summary>See the capture workflow</summary>

![Avenor Webhook Lab demo](docs/images/webhook-lab-demo.gif)

</details>

## What it does

- Captures `GET`, `POST`, `PUT`, `PATCH`, and `DELETE` requests
- Displays formatted JSON, raw payloads, query strings, and complete headers
- Filters a live request stream by method, path, content type, or body
- Replays the same method, safe headers, and payload to another endpoint
- Copies captured requests as reusable `curl` commands
- Stores the latest 100 events locally with zero telemetry
- Includes an optional public tunnel for testing external providers

## Quick start

Requirements: Node.js 20+ and pnpm.

```bash
git clone https://github.com/avenorsoftware/avenor-webhook-lab.git
cd avenor-webhook-lab
pnpm install
pnpm dev
```

Open `http://localhost:5174`. The webhook receiver runs at:

```text
http://localhost:8788/hooks/local
```

Send your first event:

```bash
curl -X POST http://localhost:8788/hooks/local \
  -H 'content-type: application/json' \
  -H 'x-webhook-event: order.created' \
  -d '{"id":"order_42","status":"created"}'
```

## Temporary public URL

Some webhook providers cannot call `localhost`. While the receiver is running, open a second terminal:

```bash
brew install cloudflared # macOS, one-time setup
pnpm tunnel
```

The command prints a temporary public URL forwarded to port `8788`. Append `/hooks/local` when configuring the provider.

> Public tunnels use a third-party relay. Treat the URL as temporary, avoid real customer data, and stop the process when testing is complete.

Replay targets are checked against an SSRF-safe network policy. Private and local addresses are blocked by default; start the server with `ALLOW_PRIVATE_NETWORK=true` only when you intentionally need to replay to a trusted local service.

## Docker

```bash
docker compose up --build
```

Open `http://localhost:8788`. Captured events are kept in the `webhook-data` Docker volume.

## Data and privacy

Events are stored in `.data/events.json` on your computer. The directory is excluded from Git. Webhook Lab includes no analytics, account system, hosted database, or automatic external transmission. Replay sends data only to the URL you explicitly enter.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Run the interface and webhook receiver with live reload |
| `pnpm tunnel` | Create an optional temporary public tunnel |
| `pnpm test` | Run payload, replay-header, and cURL tests |
| `pnpm build` | Type-check and build the production interface |
| `pnpm server` | Run the webhook receiver |

## Project status

Webhook Lab is an early public MVP. Current priorities include multiple named inboxes, signature verification helpers, WebSocket live updates, session export, and a published Docker image. Feature requests and focused pull requests are welcome.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before contributing. Report vulnerabilities privately according to [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Avenor Software

Built by [Avenor Software](https://avenorsoftware.com.tr).

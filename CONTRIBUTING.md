# Contributing to Avenor Webhook Lab

Thanks for helping improve Webhook Lab. Small, focused changes with a clear explanation are easiest to review.

## Development

1. Fork the repository and create a branch from `main`.
2. Install dependencies with `pnpm install`.
3. Start the app with `pnpm dev`.
4. Add or update tests for behavior changes.
5. Run `pnpm test` and `pnpm build` before opening a pull request.

The interface runs at `http://localhost:5174` and the receiver at `http://localhost:8788`.

## Pull requests

- Keep each pull request focused on one change.
- Never commit real webhook secrets, signatures, or customer payloads.
- Explain the user-facing impact and validation performed.
- Include screenshots for interface changes.

By contributing, you agree that your contribution is licensed under the MIT License.

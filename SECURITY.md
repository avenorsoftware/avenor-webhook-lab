# Security Policy

## Reporting a vulnerability

Please do not open a public issue for a suspected vulnerability. Email `info@avenorsoftware.com.tr` with:

- the affected version or commit;
- reproduction steps or a proof of concept;
- the potential impact;
- any suggested mitigation.

We will acknowledge the report within five business days and share progress as the issue is investigated.

## Scope note

Webhook payloads can contain credentials and personal data. Webhook Lab stores events locally in `.data/events.json`; never commit that directory. Public tunnels expose the local receiver through a third-party relay and should only be enabled for temporary testing.

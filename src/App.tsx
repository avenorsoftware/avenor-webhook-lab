import { useEffect, useMemo, useState } from "react";
import { buildCurl } from "../server/webhook-utils";
import type { ReplayResult, WebhookEvent } from "./types";

type AppState = {
  inboxId: string;
  captureUrl: string;
  events: WebhookEvent[];
};

const methodClass = (method: string) => `method method-${method.toLowerCase()}`;

function formatTime(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date(date));
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "medium"
  }).format(new Date(date));
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function CodeBlock({ children }: { children: string }) {
  return <pre className="code-block">{children || "No content"}</pre>;
}

function EmptyState({ onSample }: { onSample: () => void }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        ↳
      </div>
      <h3>Waiting for a webhook</h3>
      <p>Send a request to the inbox URL or create a sample event to explore the inspector.</p>
      <button className="button button-secondary" onClick={onSample}>
        Send sample event
      </button>
    </div>
  );
}

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [replayResult, setReplayResult] = useState<ReplayResult | null>(null);
  const [replaying, setReplaying] = useState(false);
  const [notice, setNotice] = useState("");

  async function loadState() {
    const response = await fetch("/api/state");
    if (!response.ok) throw new Error("Could not load the local inbox");
    const nextState = (await response.json()) as AppState;
    setState(nextState);
    setSelectedId((current) => {
      if (current && nextState.events.some((event) => event.id === current)) return current;
      return nextState.events[0]?.id ?? null;
    });
  }

  useEffect(() => {
    void loadState();
    const timer = window.setInterval(() => void loadState(), 2000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const events = useMemo(() => {
    const query = filter.trim().toLowerCase();
    if (!query) return state?.events ?? [];
    return (state?.events ?? []).filter((event) =>
      [event.method, event.path, event.body, event.contentType].some((value) =>
        value.toLowerCase().includes(query)
      )
    );
  }, [filter, state?.events]);

  const selectedEvent = state?.events.find((event) => event.id === selectedId) ?? null;

  async function copy(text: string, message: string) {
    await navigator.clipboard.writeText(text);
    setNotice(message);
  }

  async function sendSample() {
    const response = await fetch("/api/sample", { method: "POST" });
    if (!response.ok) return;
    const event = (await response.json()) as WebhookEvent;
    await loadState();
    setSelectedId(event.id);
    setNotice("Sample event received");
  }

  async function clearEvents() {
    if (!state?.events.length) return;
    if (!window.confirm("Clear every captured webhook from this local inbox?")) return;
    await fetch("/api/events", { method: "DELETE" });
    setSelectedId(null);
    setReplayResult(null);
    await loadState();
  }

  async function replay() {
    if (!selectedEvent || !targetUrl.trim()) {
      setNotice("Enter a replay target URL");
      return;
    }

    setReplaying(true);
    setReplayResult(null);
    try {
      const response = await fetch(`/api/events/${selectedEvent.id}/replay`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetUrl })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Replay failed");
      setReplayResult(data as ReplayResult);
      setNotice("Webhook replayed");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Replay failed");
    } finally {
      setReplaying(false);
    }
  }

  const curlCommand = selectedEvent
    ? buildCurl(selectedEvent, targetUrl.trim() || state?.captureUrl || "http://localhost:8788/hooks/local")
    : "";

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Avenor Webhook Lab home">
          <span className="brand-mark">A</span>
          <span className="brand-name">Avenor</span>
          <span className="brand-product">Webhook Lab</span>
        </a>
        <div className="server-status">
          <span className="status-dot" />
          Local server
        </div>
      </header>

      <main id="top" className="page">
        <section className="intro">
          <div>
            <p className="eyebrow">Local webhook inspector</p>
            <h1>See exactly what your webhooks send.</h1>
            <p className="intro-copy">
              Capture requests, inspect payloads, and replay events without deploying a temporary endpoint.
            </p>
          </div>
          <div className="intro-meta">
            <span>{state?.events.length ?? 0}</span>
            captured events
          </div>
        </section>

        <section className="endpoint-card" aria-label="Webhook inbox URL">
          <div>
            <span className="field-label">Your local inbox URL</span>
            <code>{state?.captureUrl ?? "Starting local server…"}</code>
          </div>
          <div className="endpoint-actions">
            <button
              className="button button-secondary"
              disabled={!state}
              onClick={() => state && void copy(state.captureUrl, "Inbox URL copied")}
            >
              Copy URL
            </button>
            <button className="button button-primary" onClick={() => void sendSample()}>
              Send sample
            </button>
          </div>
        </section>

        <section className="workspace">
          <aside className="request-panel panel">
            <div className="panel-header request-header">
              <div>
                <h2>Request stream</h2>
                <span>{state?.events.length ?? 0} events</span>
              </div>
              <button className="text-button danger" onClick={() => void clearEvents()}>
                Clear
              </button>
            </div>
            <div className="filter-wrap">
              <span aria-hidden="true">⌕</span>
              <input
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder="Filter requests"
                aria-label="Filter requests"
              />
            </div>
            <div className="request-list">
              {events.length ? (
                events.map((event) => (
                  <button
                    key={event.id}
                    className={`request-item ${selectedId === event.id ? "selected" : ""}`}
                    onClick={() => {
                      setSelectedId(event.id);
                      setReplayResult(null);
                    }}
                  >
                    <span className={methodClass(event.method)}>{event.method}</span>
                    <span className="request-summary">
                      <strong>{event.path}</strong>
                      <small>{event.contentType.split(";")[0]}</small>
                    </span>
                    <time>{formatTime(event.receivedAt)}</time>
                  </button>
                ))
              ) : (
                <div className="list-empty">No matching requests</div>
              )}
            </div>
          </aside>

          <section className="inspector panel">
            {selectedEvent ? (
              <>
                <div className="panel-header inspector-header">
                  <div className="event-title">
                    <span className={methodClass(selectedEvent.method)}>{selectedEvent.method}</span>
                    <div>
                      <h2>{selectedEvent.path}</h2>
                      <span>{formatDate(selectedEvent.receivedAt)}</span>
                    </div>
                  </div>
                  <button
                    className="button button-secondary button-small"
                    onClick={() => void copy(curlCommand, "cURL command copied")}
                  >
                    Copy as cURL
                  </button>
                </div>

                <div className="inspector-content">
                  <div className="metadata-grid">
                    <div>
                      <span>Method</span>
                      <strong>{selectedEvent.method}</strong>
                    </div>
                    <div>
                      <span>Content type</span>
                      <strong>{selectedEvent.contentType.split(";")[0]}</strong>
                    </div>
                    <div>
                      <span>Payload size</span>
                      <strong>{formatBytes(selectedEvent.size)}</strong>
                    </div>
                  </div>

                  <section className="detail-section">
                    <div className="section-title">
                      <h3>Payload</h3>
                      <span>{formatBytes(selectedEvent.size)}</span>
                    </div>
                    <CodeBlock>{selectedEvent.body}</CodeBlock>
                  </section>

                  <section className="detail-section">
                    <div className="section-title">
                      <h3>Headers</h3>
                      <span>{Object.keys(selectedEvent.headers).length} entries</span>
                    </div>
                    <div className="headers-table">
                      {Object.entries(selectedEvent.headers).map(([key, value]) => (
                        <div className="header-row" key={key}>
                          <code>{key}</code>
                          <span>{value}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="replay-card">
                    <div>
                      <h3>Replay this webhook</h3>
                      <p>Forward the same method, headers, and payload to another endpoint.</p>
                    </div>
                    <div className="replay-form">
                      <input
                        type="url"
                        value={targetUrl}
                        onChange={(event) => setTargetUrl(event.target.value)}
                        placeholder="https://example.com/webhooks"
                        aria-label="Replay target URL"
                      />
                      <button className="button button-primary" disabled={replaying} onClick={() => void replay()}>
                        {replaying ? "Sending…" : "Replay"}
                      </button>
                    </div>
                    {replayResult && (
                      <div className="replay-result">
                        <strong>{replayResult.status} {replayResult.statusText}</strong>
                        <span>{replayResult.duration} ms</span>
                        {replayResult.body && <CodeBlock>{replayResult.body}</CodeBlock>}
                      </div>
                    )}
                  </section>
                </div>
              </>
            ) : (
              <EmptyState onSample={() => void sendSample()} />
            )}
          </section>
        </section>
      </main>

      <footer>
        <span>Avenor Webhook Lab</span>
        <span>Local-first · No account required</span>
      </footer>

      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  );
}

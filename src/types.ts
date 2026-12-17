export type WebhookEvent = {
  id: string;
  inboxId: string;
  method: string;
  path: string;
  query: Record<string, string | string[]>;
  headers: Record<string, string>;
  body: string;
  contentType: string;
  size: number;
  receivedAt: string;
};

export type ReplayResult = {
  status: number;
  statusText: string;
  duration: number;
  body: string;
};

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { WebhookEvent } from "../src/types";

export class EventStore {
  private events: WebhookEvent[] = [];

  constructor(private readonly filePath: string, private readonly limit = 100) {
    this.load();
  }

  list() {
    return [...this.events];
  }

  find(id: string) {
    return this.events.find((event) => event.id === id);
  }

  add(event: WebhookEvent) {
    this.events.unshift(event);
    this.events.splice(this.limit);
    this.save();
    return event;
  }

  clear() {
    this.events = [];
    this.save();
  }

  private load() {
    if (!existsSync(this.filePath)) return;

    try {
      const parsed = JSON.parse(readFileSync(this.filePath, "utf8"));
      this.events = Array.isArray(parsed) ? parsed.slice(0, this.limit) : [];
    } catch {
      this.events = [];
    }
  }

  private save() {
    mkdirSync(dirname(this.filePath), { recursive: true });
    writeFileSync(this.filePath, JSON.stringify(this.events, null, 2));
  }
}

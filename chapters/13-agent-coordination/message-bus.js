// Chapter 13 — Agent Communication and Coordination
// MessageBus — registers agent handlers and routes messages between them.

import { EventEmitter } from "node:events";

export class MessageBus extends EventEmitter {
  constructor() {
    super();
    this.history = [];
    this.handlers = new Map();
  }

  register(agentName, handler) {
    this.handlers.set(agentName, handler);
  }

  async send(message) {
    this.history.push(message);

    if (message.to === "*") {
      const results = [];
      for (const [name, handler] of this.handlers) {
        if (name !== message.from) {
          results.push(await handler(message));
        }
      }
      return results;
    }

    const handler = this.handlers.get(message.to);
    if (!handler) {
      throw new Error(`No agent registered as "${message.to}"`);
    }

    const response = await handler(message);
    if (response) {
      this.history.push(response);
    }
    return response;
  }

  getHistory(filter = {}) {
    return this.history.filter((msg) => {
      if (filter.from && msg.from !== filter.from) return false;
      if (filter.to && msg.to !== filter.to) return false;
      if (filter.type && msg.type !== filter.type) return false;
      return true;
    });
  }

  clear() {
    this.history = [];
  }
}

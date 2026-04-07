// Chapter 13 — Agent Communication and Coordination
// AgentMessage — common envelope for inter-agent messages.

import { randomUUID } from "node:crypto";

export class AgentMessage {
  constructor({ from, to, type, content, metadata = {} }) {
    this.id = randomUUID();
    this.from = from;
    this.to = to;
    this.type = type;
    this.content = content;
    this.metadata = metadata;
    this.timestamp = new Date().toISOString();
  }

  static request(from, to, content, metadata = {}) {
    return new AgentMessage({ from, to, type: "request", content, metadata });
  }

  static response(from, to, content, metadata = {}) {
    return new AgentMessage({ from, to, type: "response", content, metadata });
  }

  static broadcast(from, content, metadata = {}) {
    return new AgentMessage({ from, to: "*", type: "broadcast", content, metadata });
  }
}

// Chapter 13 — Agent Communication and Coordination
// Blackboard — shared key/value workspace with change log and subscriptions.

export class Blackboard {
  constructor() {
    this.state = new Map();
    this.changeLog = [];
    this.subscribers = new Map();
  }

  write(key, value, author) {
    const previous = this.state.get(key);
    this.state.set(key, value);

    const entry = {
      key,
      value,
      author,
      previous,
      timestamp: new Date().toISOString(),
    };
    this.changeLog.push(entry);

    const handlers = this.subscribers.get(key) || [];
    for (const handler of handlers) {
      handler(entry);
    }

    return entry;
  }

  read(key) {
    return this.state.get(key);
  }

  readAll() {
    return Object.fromEntries(this.state);
  }

  has(key) {
    return this.state.has(key);
  }

  subscribe(key, handler) {
    if (!this.subscribers.has(key)) {
      this.subscribers.set(key, []);
    }
    this.subscribers.get(key).push(handler);
  }

  getHistory(key) {
    return this.changeLog.filter((entry) => entry.key === key);
  }

  getAuthorEntries(author) {
    return this.changeLog.filter((entry) => entry.author === author);
  }

  clear() {
    this.state.clear();
    this.changeLog = [];
  }
}

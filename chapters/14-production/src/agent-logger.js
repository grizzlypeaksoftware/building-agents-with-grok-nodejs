// Chapter 14 — Going to Production
// AgentLogger — structured JSON logging with child contexts.

export class AgentLogger {
  constructor({ service = "agent-server", minLevel = "info" } = {}) {
    this.service = service;
    this.levels = { debug: 0, info: 1, warn: 2, error: 3 };
    this.minLevel = this.levels[minLevel] || 0;
  }

  log(level, event, data = {}) {
    if (this.levels[level] < this.minLevel) return;

    const entry = {
      timestamp: new Date().toISOString(),
      level,
      service: this.service,
      event,
      ...data,
    };

    const output = JSON.stringify(entry);

    if (level === "error") {
      console.error(output);
    } else if (level === "warn") {
      console.warn(output);
    } else {
      console.log(output);
    }

    return entry;
  }

  debug(event, data) {
    return this.log("debug", event, data);
  }
  info(event, data) {
    return this.log("info", event, data);
  }
  warn(event, data) {
    return this.log("warn", event, data);
  }
  error(event, data) {
    return this.log("error", event, data);
  }

  child(context) {
    const child = new AgentLogger({
      service: this.service,
      minLevel: Object.keys(this.levels).find((k) => this.levels[k] === this.minLevel),
    });

    const parentLog = child.log.bind(child);
    child.log = (level, event, data = {}) => {
      return parentLog(level, event, { ...context, ...data });
    };

    return child;
  }
}

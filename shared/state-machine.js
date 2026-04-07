// shared/state-machine.js
// StateMachine class introduced in Chapter 11.
// Supports async handlers, guards, transition actions, listeners, and checkpointing.

export class StateMachine {
  constructor({ name, initialState, context = {} }) {
    this.name = name;
    this.states = new Map();
    this.transitions = [];
    this.currentState = null;
    this.initialState = initialState;
    this.context = context;
    this.history = [];
    this.listeners = new Map();
  }

  addState(name, { onEnter = null, onExit = null, metadata = {} } = {}) {
    this.states.set(name, { name, onEnter, onExit, metadata });
    return this;
  }

  addTransition({ from, to, event, guard = null, action = null }) {
    this.transitions.push({ from, to, event, guard, action });
    return this;
  }

  on(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }
    this.listeners.get(eventName).push(callback);
    return this;
  }

  async start() {
    if (!this.states.has(this.initialState)) {
      throw new Error(`Initial state "${this.initialState}" is not defined.`);
    }

    this.currentState = this.initialState;
    this._logTransition(null, this.initialState, "START");

    const state = this.states.get(this.currentState);
    if (state.onEnter) {
      await state.onEnter(this.context);
    }

    this._emit("stateChange", { from: null, to: this.currentState, event: "START" });
  }

  async send(event, payload = {}) {
    if (!this.currentState) {
      throw new Error("State machine has not been started. Call start() first.");
    }

    const candidates = this.transitions.filter(
      (t) => t.from === this.currentState && t.event === event
    );

    if (candidates.length === 0) {
      console.warn(`No transition from "${this.currentState}" for event "${event}".`);
      return false;
    }

    for (const transition of candidates) {
      if (transition.guard) {
        const allowed = await transition.guard(this.context, payload);
        if (!allowed) continue;
      }

      const fromState = this.states.get(this.currentState);
      const toState = this.states.get(transition.to);

      if (!toState) {
        throw new Error(`Target state "${transition.to}" is not defined.`);
      }

      if (fromState.onExit) {
        await fromState.onExit(this.context);
      }

      if (transition.action) {
        await transition.action(this.context, payload);
      }

      const previousState = this.currentState;
      this.currentState = transition.to;
      this._logTransition(previousState, transition.to, event);

      if (toState.onEnter) {
        await toState.onEnter(this.context);
      }

      this._emit("stateChange", {
        from: previousState,
        to: this.currentState,
        event,
      });

      return true;
    }

    console.warn(`All guards failed for event "${event}" in state "${this.currentState}".`);
    return false;
  }

  getState() {
    return this.currentState;
  }

  getHistory() {
    return [...this.history];
  }

  getAvailableEvents() {
    return this.transitions
      .filter((t) => t.from === this.currentState)
      .map((t) => t.event);
  }

  _logTransition(from, to, event) {
    this.history.push({
      from,
      to,
      event,
      timestamp: new Date().toISOString(),
    });
  }

  _emit(eventName, data) {
    const callbacks = this.listeners.get(eventName) || [];
    for (const cb of callbacks) {
      cb(data);
    }
  }

  checkpoint() {
    return JSON.stringify({
      name: this.name,
      currentState: this.currentState,
      initialState: this.initialState,
      context: this.context,
      history: this.history,
    });
  }

  static restore(json, stateDefinitions) {
    const data = JSON.parse(json);
    const machine = new StateMachine({
      name: data.name,
      initialState: data.initialState,
      context: data.context,
    });

    for (const stateDef of stateDefinitions.states) {
      machine.addState(stateDef.name, stateDef);
    }
    for (const transDef of stateDefinitions.transitions) {
      machine.addTransition(transDef);
    }

    machine.currentState = data.currentState;
    machine.history = data.history;

    return machine;
  }
}

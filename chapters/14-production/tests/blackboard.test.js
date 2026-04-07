// Chapter 14 — Going to Production
// Tests for the Blackboard from Chapter 13.
// Run: node --test chapters/14-production/tests/blackboard.test.js

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Blackboard } from "../../13-agent-coordination/blackboard.js";

describe("Blackboard", () => {
  it("should write and read values", () => {
    const bb = new Blackboard();
    bb.write("key1", "value1", "agent-a");
    assert.strictEqual(bb.read("key1"), "value1");
  });

  it("should track change history", () => {
    const bb = new Blackboard();
    bb.write("key1", "v1", "agent-a");
    bb.write("key1", "v2", "agent-b");

    const history = bb.getHistory("key1");
    assert.strictEqual(history.length, 2);
    assert.strictEqual(history[0].author, "agent-a");
    assert.strictEqual(history[1].author, "agent-b");
    assert.strictEqual(history[1].previous, "v1");
  });

  it("should notify subscribers on write", () => {
    const bb = new Blackboard();
    let notified = false;

    bb.subscribe("key1", (entry) => {
      notified = true;
      assert.strictEqual(entry.value, "hello");
    });

    bb.write("key1", "hello", "agent-a");
    assert.strictEqual(notified, true);
  });
});

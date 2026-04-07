// Chapter 4 — Prompt Engineering for Grok
// Listing: prompt-harness.js — compare prompting strategies head-to-head
// Run: node chapters/04-prompt-engineering/04-prompt-harness.js

import "dotenv/config";
import { GrokClient } from "../../shared/grok-client.js";

const grok = new GrokClient();

class TestCase {
  constructor(input, expected, evaluator = null) {
    this.input = input;
    this.expected = expected;
    this.evaluator =
      evaluator ||
      ((output, expected) => output.toLowerCase().includes(expected.toLowerCase()));
  }

  evaluate(output) {
    return this.evaluator(output, this.expected);
  }
}

class PromptStrategy {
  constructor(name, buildMessages) {
    this.name = name;
    this.buildMessages = buildMessages;
  }
}

async function runHarness(strategies, testCases, options = {}) {
  const { runs = 1, temperature = 0, verbose = true } = options;

  const results = {};

  for (const strategy of strategies) {
    results[strategy.name] = {
      passed: 0,
      failed: 0,
      errors: 0,
      totalTokens: 0,
      totalLatency: 0,
      details: [],
    };

    if (verbose) {
      console.log(`\nTesting strategy: "${strategy.name}"`);
      console.log("-".repeat(50));
    }

    for (const testCase of testCases) {
      let passCount = 0;

      for (let run = 0; run < runs; run++) {
        const messages = strategy.buildMessages(testCase.input);
        const startTime = Date.now();

        try {
          const result = await grok.chat(messages, { temperature });
          const latency = Date.now() - startTime;
          const output = result.content;
          const passed = testCase.evaluate(output);

          if (passed) passCount++;

          results[strategy.name].totalTokens += result.usage.total_tokens;
          results[strategy.name].totalLatency += latency;

          if (verbose && runs === 1) {
            const status = passed ? "PASS" : "FAIL";
            const preview = output.substring(0, 80).replace(/\n/g, " ");
            console.log(
              `  [${status}] "${testCase.input.substring(0, 40)}..." → "${preview}..."`
            );
          }
        } catch (error) {
          results[strategy.name].errors++;
          if (verbose) {
            console.log(
              `  [ERROR] "${testCase.input.substring(0, 40)}..." → ${error.message}`
            );
          }
        }
      }

      const passed = passCount > runs / 2;
      if (passed) {
        results[strategy.name].passed++;
      } else {
        results[strategy.name].failed++;
      }

      results[strategy.name].details.push({
        input: testCase.input,
        expected: testCase.expected,
        passRate: passCount / runs,
      });
    }
  }

  return results;
}

function printResults(results, testCases) {
  console.log("\n" + "=".repeat(70));
  console.log("RESULTS SUMMARY");
  console.log("=".repeat(70));

  const headers = ["Strategy", "Passed", "Failed", "Errors", "Accuracy", "Avg Tokens", "Avg Latency"];
  console.log(headers.map((h) => h.padEnd(12)).join(""));
  console.log("-".repeat(70));

  for (const [name, data] of Object.entries(results)) {
    const total = data.passed + data.failed + data.errors;
    const accuracy = total > 0 ? ((data.passed / total) * 100).toFixed(0) + "%" : "N/A";
    const avgTokens = total > 0 ? Math.round(data.totalTokens / total) : 0;
    const avgLatency = total > 0 ? Math.round(data.totalLatency / total) + "ms" : "N/A";

    const row = [
      name.substring(0, 12).padEnd(12),
      String(data.passed).padEnd(12),
      String(data.failed).padEnd(12),
      String(data.errors).padEnd(12),
      accuracy.padEnd(12),
      String(avgTokens).padEnd(12),
      avgLatency.padEnd(12),
    ];
    console.log(row.join(""));
  }

  console.log("\n" + "=".repeat(70));
  console.log("PER-TEST BREAKDOWN");
  console.log("=".repeat(70));

  for (let i = 0; i < testCases.length; i++) {
    console.log(`\nTest ${i + 1}: "${testCases[i].input.substring(0, 50)}..."`);
    console.log(`Expected: "${testCases[i].expected}"`);
    for (const [name, data] of Object.entries(results)) {
      const detail = data.details[i];
      const rate = (detail.passRate * 100).toFixed(0);
      console.log(`  ${name}: ${rate}% pass rate`);
    }
  }
}

async function main() {
  const testCases = [
    new TestCase("The login button doesn't work on Safari", "bug"),
    new TestCase("Can we add a dark mode option?", "feature"),
    new TestCase("How do I export my data as CSV?", "question"),
    new TestCase("Your app deleted all my files and I want a refund", "complaint"),
    new TestCase("The API returns 500 errors intermittently under load", "bug"),
    new TestCase("It would be great if the dashboard showed real-time metrics", "feature"),
    new TestCase("What programming languages does your API support?", "question"),
    new TestCase("I've been a customer for 3 years and the service keeps getting worse", "complaint"),
  ];

  const strategies = [
    new PromptStrategy("zero-shot", (input) => [
      {
        role: "system",
        content:
          "Classify the support ticket as: bug, feature, question, or complaint. " +
          "Respond with only the label.",
      },
      { role: "user", content: input },
    ]),

    new PromptStrategy("few-shot", (input) => [
      { role: "system", content: "Classify the support ticket. Respond with only the label." },
      { role: "user", content: "The page crashes when I upload a PDF" },
      { role: "assistant", content: "bug" },
      { role: "user", content: "Please add two-factor authentication" },
      { role: "assistant", content: "feature" },
      { role: "user", content: "Where can I find the API documentation?" },
      { role: "assistant", content: "question" },
      { role: "user", content: "This is the worst service I have ever used" },
      { role: "assistant", content: "complaint" },
      { role: "user", content: input },
    ]),

    new PromptStrategy("cot", (input) => [
      {
        role: "system",
        content:
          "Classify the support ticket as: bug, feature, question, or complaint.\n\n" +
          "Think step by step:\n" +
          "1. What is the user describing?\n" +
          "2. Is it about something broken (bug), something new they want (feature), " +
          "information they need (question), or dissatisfaction (complaint)?\n" +
          "3. State your classification.\n\n" +
          "End your response with the label on its own line: bug, feature, question, or complaint.",
      },
      { role: "user", content: input },
    ]),

    new PromptStrategy("detailed", (input) => [
      {
        role: "system",
        content:
          "You are a customer support ticket classifier. Analyze the ticket and " +
          "assign exactly one label.\n\n" +
          "LABELS:\n" +
          "- bug: Something is broken, not working, erroring, crashing, or behaving unexpectedly\n" +
          "- feature: A request for new functionality, enhancement, or capability\n" +
          "- question: A request for information, help, or guidance\n" +
          "- complaint: Expression of dissatisfaction, frustration, or a demand for resolution\n\n" +
          "RULES:\n" +
          "- If a ticket contains both a bug report and a complaint, classify as bug\n" +
          "- If a ticket asks a question about a broken feature, classify as bug\n" +
          "- Respond with ONLY the label, nothing else",
      },
      { role: "user", content: input },
    ]),
  ];

  console.log("Running prompt comparison harness...");
  console.log(`${strategies.length} strategies x ${testCases.length} test cases\n`);

  const results = await runHarness(strategies, testCases, {
    runs: 1,
    temperature: 0,
    verbose: true,
  });

  printResults(results, testCases);

  grok.printUsageReport();
}

main();

// Chapter 2 — Chat Completions and the Basics
// Listing: diagnostic.js — exercise every concept from this chapter
// Run: node chapters/02-chat-completions/09-diagnostic.js

import { GrokClient } from "../../shared/grok-client.js";

async function runDiagnostics() {
  console.log("=== Grok API Diagnostic ===\n");

  const grok = new GrokClient();

  // Test 1: Basic connectivity
  console.log("1. Testing basic connectivity...");
  try {
    const result = await grok.ask("Say 'OK' and nothing else.");
    console.log(`   Response: "${result.content.trim()}"`);
    console.log(`   Model: ${result.raw.model}`);
    console.log(`   Tokens: ${result.usage.total_tokens}`);
    console.log("   PASS\n");
  } catch (error) {
    console.log(`   FAIL: ${error.message}\n`);
    return;
  }

  // Test 2: System prompt adherence
  console.log("2. Testing system prompt adherence...");
  const formatResult = await grok.chat([
    {
      role: "system",
      content: "Always respond with exactly one word, no punctuation.",
    },
    { role: "user", content: "What color is the sky?" },
  ]);
  const word = formatResult.content.trim();
  const isOneWord = word.split(/\s+/).length === 1;
  console.log(`   Response: "${word}" (one word: ${isOneWord})`);
  console.log(`   ${isOneWord ? "PASS" : "WARN — model did not follow format constraint"}\n`);

  // Test 3: Temperature = 0 determinism
  console.log("3. Testing determinism (temperature=0)...");
  const messages = [
    { role: "user", content: "What is 2 + 2? Reply with just the number." },
  ];
  const r1 = await grok.chat(messages, { temperature: 0 });
  const r2 = await grok.chat(messages, { temperature: 0 });
  const match = r1.content.trim() === r2.content.trim();
  console.log(`   Response 1: "${r1.content.trim()}"`);
  console.log(`   Response 2: "${r2.content.trim()}"`);
  console.log(`   Identical: ${match}`);
  console.log(`   ${match ? "PASS" : "WARN — non-deterministic at temperature 0"}\n`);

  // Test 4: Streaming
  console.log("4. Testing streaming...");
  process.stdout.write("   Streamed: ");
  let streamedLength = 0;
  const streamResult = await grok.stream(
    [{ role: "user", content: "Count from 1 to 5, separated by commas." }],
    {
      onChunk: (text) => {
        process.stdout.write(text);
        streamedLength += text.length;
      },
    }
  );
  console.log();
  console.log(`   Chunks received: ${streamedLength > 0}`);
  console.log(`   Full text length: ${streamResult.content.length}`);
  console.log("   PASS\n");

  // Test 5: Multi-turn conversation
  console.log("5. Testing multi-turn conversation...");
  const conversation = [
    { role: "system", content: "You are a math tutor. Be concise." },
    { role: "user", content: "What is the square root of 144?" },
  ];
  const turn1 = await grok.chat(conversation);
  conversation.push({ role: "assistant", content: turn1.content });
  conversation.push({ role: "user", content: "Now multiply that by 3." });
  const turn2 = await grok.chat(conversation);
  console.log(`   Turn 1: "${turn1.content.trim().substring(0, 60)}"`);
  console.log(`   Turn 2: "${turn2.content.trim().substring(0, 60)}"`);
  const has36 = turn2.content.includes("36");
  console.log(`   Correct context retention: ${has36}`);
  console.log(`   ${has36 ? "PASS" : "WARN"}\n`);

  // Summary
  grok.printUsageReport();
  console.log("=== Diagnostic Complete ===");
}

runDiagnostics();

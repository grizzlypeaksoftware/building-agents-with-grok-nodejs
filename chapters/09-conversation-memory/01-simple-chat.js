// Chapter 9 — Conversation Memory
// Listing: SimpleChat — naive growing-array memory (the starting point)
// Run: node chapters/09-conversation-memory/01-simple-chat.js

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

class SimpleChat {
  constructor(systemPrompt) {
    this.messages = [{ role: "system", content: systemPrompt }];
  }

  async send(userMessage) {
    this.messages.push({ role: "user", content: userMessage });

    const response = await client.chat.completions.create({
      model: "grok-4",
      messages: this.messages,
    });

    const reply = response.choices[0].message.content;
    this.messages.push({ role: "assistant", content: reply });

    return reply;
  }
}

const chat = new SimpleChat("You are a friendly assistant who remembers everything.");
console.log(await chat.send("My name is Alex."));
console.log(await chat.send("I live in Portland."));
console.log(await chat.send("What do you know about me?"));

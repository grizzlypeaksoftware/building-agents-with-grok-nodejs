// Chapter 12 — The Router Pattern
// SpecialistAgent — a focused tool-using agent with name, system prompt, and tools.

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export class SpecialistAgent {
  constructor({ name, description, systemPrompt, tools = [], model = "grok-4" }) {
    this.name = name;
    this.description = description;
    this.systemPrompt = systemPrompt;
    this.tools = tools;
    this.model = model;

    this.toolSchemas =
      tools.length > 0
        ? tools.map((t) => ({
            type: "function",
            function: {
              name: t.name,
              description: t.description,
              parameters: t.parameters,
            },
          }))
        : undefined;
  }

  async process(request, conversationHistory = []) {
    const messages = [
      { role: "system", content: this.systemPrompt },
      ...conversationHistory,
      { role: "user", content: request },
    ];

    let iterations = 0;
    const maxIterations = 10;

    while (iterations < maxIterations) {
      iterations++;

      const requestBody = {
        model: this.model,
        messages,
      };

      if (this.toolSchemas) {
        requestBody.tools = this.toolSchemas;
      }

      const response = await client.chat.completions.create(requestBody);
      const message = response.choices[0].message;

      if (!message.tool_calls || message.tool_calls.length === 0) {
        return {
          agent: this.name,
          response: message.content,
          iterations,
          usage: response.usage,
        };
      }

      messages.push(message);

      for (const toolCall of message.tool_calls) {
        const tool = this.tools.find((t) => t.name === toolCall.function.name);
        let result;

        if (!tool) {
          result = JSON.stringify({ error: `Unknown tool: ${toolCall.function.name}` });
        } else {
          try {
            const args = JSON.parse(toolCall.function.arguments);
            const output = await tool.execute(args);
            result = typeof output === "string" ? output : JSON.stringify(output);
          } catch (err) {
            result = JSON.stringify({ error: err.message });
          }
        }

        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: result,
        });
      }
    }

    return {
      agent: this.name,
      response: "Reached maximum iterations without a final response.",
      iterations: maxIterations,
      usage: null,
    };
  }
}

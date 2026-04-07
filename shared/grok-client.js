// shared/grok-client.js
// The reusable GrokClient class introduced in Chapter 2.
// Every chapter from 2 onward imports this.

import "dotenv/config";
import OpenAI from "openai";

export class GrokClient {
  constructor(options = {}) {
    const {
      apiKey = process.env.XAI_API_KEY,
      model = "grok-4-fast",
      maxRetries = 3,
      temperature = 0,
    } = options;

    if (!apiKey) {
      throw new Error(
        "XAI_API_KEY is required. Set it in your .env file or pass it as apiKey."
      );
    }

    this.client = new OpenAI({
      apiKey,
      baseURL: "https://api.x.ai/v1",
    });

    this.defaultModel = model;
    this.maxRetries = maxRetries;
    this.defaultTemperature = temperature;

    // Token usage tracking
    this.usage = {
      promptTokens: 0,
      completionTokens: 0,
      requests: 0,
    };
  }

  /**
   * Send a chat completion request and return the full response text.
   */
  async chat(messages, options = {}) {
    const {
      model = this.defaultModel,
      temperature = this.defaultTemperature,
      maxTokens,
      responseFormat,
    } = options;

    const params = {
      model,
      messages,
      temperature,
    };

    if (maxTokens) params.max_tokens = maxTokens;
    if (responseFormat) params.response_format = responseFormat;

    const response = await this._callWithRetry(() =>
      this.client.chat.completions.create(params)
    );

    this._trackUsage(response.usage);

    return {
      content: response.choices[0].message.content,
      finishReason: response.choices[0].finish_reason,
      usage: response.usage,
      raw: response,
    };
  }

  /**
   * Send a chat completion request with streaming. Calls onChunk for each token.
   * Returns the complete response text.
   */
  async stream(messages, options = {}) {
    const {
      model = this.defaultModel,
      temperature = this.defaultTemperature,
      maxTokens,
      onChunk = (text) => process.stdout.write(text),
    } = options;

    const params = {
      model,
      messages,
      temperature,
      stream: true,
      stream_options: { include_usage: true },
    };

    if (maxTokens) params.max_tokens = maxTokens;

    const stream = await this._callWithRetry(() =>
      this.client.chat.completions.create(params)
    );

    const chunks = [];
    let usage = null;

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        onChunk(content);
        chunks.push(content);
      }
      if (chunk.usage) {
        usage = chunk.usage;
      }
    }

    if (usage) {
      this._trackUsage(usage);
    }

    return {
      content: chunks.join(""),
      usage,
    };
  }

  /**
   * Send a chat completion request with structured output (Zod schema).
   * Returns the parsed and validated object. Introduced in Chapter 3.
   */
  async chatStructured(messages, zodSchema, schemaName, options = {}) {
    const { zodResponseFormat } = await import("openai/helpers/zod");

    const result = await this.chat(messages, {
      ...options,
      responseFormat: zodResponseFormat(zodSchema, schemaName),
    });

    const parsed = JSON.parse(result.content);
    const validated = zodSchema.parse(parsed);

    return {
      data: validated,
      usage: result.usage,
      raw: result.raw,
    };
  }

  /**
   * Quick helper: send a single user message with an optional system prompt.
   */
  async ask(question, systemPrompt = null) {
    const messages = [];
    if (systemPrompt) {
      messages.push({ role: "system", content: systemPrompt });
    }
    messages.push({ role: "user", content: question });

    return this.chat(messages);
  }

  /**
   * Get a usage report.
   */
  getUsageReport() {
    const totalTokens = this.usage.promptTokens + this.usage.completionTokens;
    return {
      requests: this.usage.requests,
      promptTokens: this.usage.promptTokens,
      completionTokens: this.usage.completionTokens,
      totalTokens,
    };
  }

  /**
   * Print a usage report to the console.
   */
  printUsageReport() {
    const report = this.getUsageReport();
    console.log("\n--- GrokClient Usage Report ---");
    console.log(`Requests:         ${report.requests}`);
    console.log(`Prompt tokens:    ${report.promptTokens.toLocaleString()}`);
    console.log(`Completion tokens: ${report.completionTokens.toLocaleString()}`);
    console.log(`Total tokens:     ${report.totalTokens.toLocaleString()}`);
    console.log("-------------------------------\n");
  }

  // --- Private methods ---

  _trackUsage(usage) {
    if (!usage) return;
    this.usage.promptTokens += usage.prompt_tokens;
    this.usage.completionTokens += usage.completion_tokens;
    this.usage.requests += 1;
  }

  async _callWithRetry(fn) {
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        // Never retry auth errors
        if (error.status === 401 || error.status === 403) {
          throw new Error(
            `Authentication failed (${error.status}). Check your XAI_API_KEY.`
          );
        }

        // Never retry validation errors
        if (error.status === 400) {
          throw error;
        }

        if (attempt === this.maxRetries) {
          throw error;
        }

        const baseDelay = Math.pow(2, attempt) * 1000;
        const jitter = Math.random() * 1000;
        const delay = baseDelay + jitter;

        console.warn(
          `[GrokClient] Request failed (attempt ${attempt + 1}/${this.maxRetries + 1}): ` +
          `${error.message}. Retrying in ${Math.round(delay)}ms...`
        );

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
}

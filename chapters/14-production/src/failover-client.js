// Chapter 14 — Going to Production
// FailoverClient — multi-provider chat completions with circuit breaker.

import OpenAI from "openai";

export class FailoverClient {
  constructor(providers) {
    this.providers = providers.map((p) => ({
      name: p.name,
      client: new OpenAI({ apiKey: p.apiKey, baseURL: p.baseURL }),
      model: p.model,
      priority: p.priority || 0,
      failures: 0,
      lastFailure: null,
      circuitOpen: false,
    }));

    this.providers.sort((a, b) => a.priority - b.priority);
    this.circuitResetMs = 60000;
    this.maxFailures = 3;
  }

  getAvailableProviders() {
    const now = Date.now();
    return this.providers.filter((p) => {
      if (!p.circuitOpen) return true;
      if (now - p.lastFailure > this.circuitResetMs) {
        p.circuitOpen = false;
        p.failures = 0;
        return true;
      }
      return false;
    });
  }

  async chatCompletion(params) {
    const available = this.getAvailableProviders();

    if (available.length === 0) {
      throw new Error("All providers are unavailable");
    }

    let lastError;

    for (const provider of available) {
      try {
        const response = await provider.client.chat.completions.create({
          ...params,
          model: provider.model,
        });

        provider.failures = 0;
        provider.circuitOpen = false;

        return { ...response, _provider: provider.name };
      } catch (error) {
        provider.failures += 1;
        provider.lastFailure = Date.now();

        if (provider.failures >= this.maxFailures) {
          provider.circuitOpen = true;
          console.error(
            `[failover] Circuit opened for ${provider.name} after ${provider.failures} failures`
          );
        }

        console.warn(
          `[failover] ${provider.name} failed: ${error.message}. Trying next provider...`
        );
        lastError = error;
      }
    }

    throw new Error(`All providers failed. Last error: ${lastError?.message}`);
  }
}

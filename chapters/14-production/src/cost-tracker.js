// Chapter 14 — Going to Production
// CostTracker — converts token usage into dollar amounts and reports per user/agent.

export const PRICING = {
  "grok-4": { input: 0.003, output: 0.015 },
  "grok-4-fast": { input: 0.0005, output: 0.003 },
};

export class CostTracker {
  constructor() {
    this.records = [];
  }

  record({ taskId, userId, agent, tokens, elapsed, model = "grok-4-fast" }) {
    const pricing = PRICING[model] || PRICING["grok-4-fast"];
    const inputCost = ((tokens.prompt_tokens || 0) / 1000) * pricing.input;
    const outputCost = ((tokens.completion_tokens || 0) / 1000) * pricing.output;

    const entry = {
      taskId,
      userId,
      agent,
      model,
      promptTokens: tokens.prompt_tokens || 0,
      completionTokens: tokens.completion_tokens || 0,
      totalTokens: tokens.total_tokens || 0,
      inputCost,
      outputCost,
      totalCost: inputCost + outputCost,
      elapsed,
      timestamp: new Date(),
    };

    this.records.push(entry);
    return entry;
  }

  getReport({ userId, since, until } = {}) {
    let filtered = this.records;

    if (userId) filtered = filtered.filter((r) => r.userId === userId);
    if (since) filtered = filtered.filter((r) => r.timestamp >= since);
    if (until) filtered = filtered.filter((r) => r.timestamp <= until);

    const totalCost = filtered.reduce((sum, r) => sum + r.totalCost, 0);
    const totalTokens = filtered.reduce((sum, r) => sum + r.totalTokens, 0);
    const totalRequests = filtered.length;

    const byUser = {};
    for (const record of filtered) {
      if (!byUser[record.userId]) byUser[record.userId] = { cost: 0, tokens: 0, requests: 0 };
      byUser[record.userId].cost += record.totalCost;
      byUser[record.userId].tokens += record.totalTokens;
      byUser[record.userId].requests += 1;
    }

    const byAgent = {};
    for (const record of filtered) {
      if (!byAgent[record.agent]) byAgent[record.agent] = { cost: 0, tokens: 0, requests: 0 };
      byAgent[record.agent].cost += record.totalCost;
      byAgent[record.agent].tokens += record.totalTokens;
      byAgent[record.agent].requests += 1;
    }

    return {
      summary: {
        totalCost: Math.round(totalCost * 10000) / 10000,
        totalTokens,
        totalRequests,
        avgCostPerRequest:
          totalRequests > 0 ? Math.round((totalCost / totalRequests) * 10000) / 10000 : 0,
        avgTokensPerRequest:
          totalRequests > 0 ? Math.round(totalTokens / totalRequests) : 0,
      },
      byUser,
      byAgent,
      records: filtered,
    };
  }

  getUserBudget(userId, budgetLimit) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayRecords = this.records.filter(
      (r) => r.userId === userId && r.timestamp >= today
    );

    const spent = todayRecords.reduce((sum, r) => sum + r.totalCost, 0);

    return {
      spent: Math.round(spent * 10000) / 10000,
      limit: budgetLimit,
      remaining: Math.round((budgetLimit - spent) * 10000) / 10000,
      exceeded: spent >= budgetLimit,
    };
  }
}

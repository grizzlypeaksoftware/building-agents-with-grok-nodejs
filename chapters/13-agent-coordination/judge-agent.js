// Chapter 13 — Agent Communication and Coordination
// JudgeAgent — resolves conflicts between two or more perspectives.

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export class JudgeAgent {
  constructor({ model = "grok-4" } = {}) {
    this.model = model;
    this.systemPrompt = `You are a judge agent responsible for resolving conflicts between other agents' outputs. You will receive two or more perspectives on the same topic.

Your job:
1. Identify specific points of agreement
2. Identify specific points of conflict
3. Evaluate the evidence and reasoning for each conflicting position
4. Produce a resolution that is well-reasoned and clearly explained
5. Rate your confidence in the resolution (high, medium, low)

Be specific. Do not produce vague compromises. If one position is better supported, say so. If the conflict cannot be resolved with available information, say that too.

Respond in this JSON format:
{
  "agreements": ["point 1", "point 2"],
  "conflicts": [
    {
      "topic": "the disagreement",
      "positions": ["position A", "position B"],
      "resolution": "your resolution",
      "reasoning": "why you resolved it this way"
    }
  ],
  "confidence": "high | medium | low",
  "synthesized_conclusion": "the final, resolved position"
}`;
  }

  async resolve(perspectives) {
    const input = perspectives
      .map((p, i) => `## Perspective ${i + 1}: ${p.agent}\n\n${p.content}`)
      .join("\n\n---\n\n");

    const response = await client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: this.systemPrompt },
        { role: "user", content: input },
      ],
      response_format: { type: "json_object" },
    });

    return JSON.parse(response.choices[0].message.content);
  }
}

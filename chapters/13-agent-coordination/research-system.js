// Chapter 13 — Agent Communication and Coordination
// Multi-agent research system: Research → Analysis → Writing → Review (with revision loop).

import "dotenv/config";
import OpenAI from "openai";
import { Blackboard } from "./blackboard.js";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

export class ResearchAgent {
  constructor() {
    this.name = "research-agent";
    this.model = "grok-4-fast";
    this.systemPrompt = `You are a thorough research agent. Given a topic, produce a comprehensive research brief that includes:

1. Key facts and statistics (with approximate dates/sources where possible)
2. Major players and stakeholders
3. Current trends and developments
4. Open questions and areas of uncertainty
5. Potential biases or limitations in available information

Be thorough but concise. Focus on verifiable information.
Format your output as structured markdown with clear sections.`;
  }

  async execute(topic, blackboard) {
    console.log(`[${this.name}] Researching: ${topic}`);

    const response = await client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: this.systemPrompt },
        { role: "user", content: `Research the following topic thoroughly: ${topic}` },
      ],
    });

    const findings = response.choices[0].message.content;
    blackboard.write("research_findings", findings, this.name);
    blackboard.write("research_tokens", response.usage, this.name);

    return findings;
  }
}

export class AnalysisAgent {
  constructor() {
    this.name = "analysis-agent";
    this.model = "grok-4";
    this.systemPrompt = `You are an analytical agent. You receive raw research findings and extract structured insights. Your job:

1. Identify the 3-5 most significant insights from the research
2. Note any contradictions or tensions in the data
3. Assess confidence levels (high/medium/low) for each insight
4. Identify gaps — what important information is missing?
5. Suggest implications — what do these findings mean for the reader?

Produce structured output with clear sections for each element above.
Be rigorous. If the research is vague on a point, say so.`;
  }

  async execute(blackboard) {
    const findings = blackboard.read("research_findings");
    if (!findings) throw new Error("No research findings available on blackboard");

    console.log(`[${this.name}] Analyzing findings...`);

    const response = await client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: this.systemPrompt },
        {
          role: "user",
          content: `Analyze these research findings and extract structured insights:\n\n${findings}`,
        },
      ],
    });

    const analysis = response.choices[0].message.content;
    blackboard.write("analysis", analysis, this.name);
    blackboard.write("analysis_tokens", response.usage, this.name);

    return analysis;
  }
}

export class WritingAgent {
  constructor() {
    this.name = "writing-agent";
    this.model = "grok-4-fast";
    this.systemPrompt = `You are a professional writing agent. You produce clear, well-structured reports from research findings and analysis.

Your reports should:
1. Open with an executive summary (2-3 sentences)
2. Present findings organized by theme, not by source
3. Integrate analysis and evidence naturally
4. Use clear headers and concise paragraphs
5. Close with key takeaways and recommended next steps

Write in a professional, direct tone. No filler. No hedging unless uncertainty is genuine and important to note.
Target length: 800-1200 words.`;
  }

  async execute(blackboard) {
    const findings = blackboard.read("research_findings");
    const analysis = blackboard.read("analysis");

    if (!findings || !analysis) {
      throw new Error("Missing research findings or analysis on blackboard");
    }

    console.log(`[${this.name}] Writing report...`);

    const response = await client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: this.systemPrompt },
        {
          role: "user",
          content: `Write a research report based on the following:\n\n## Research Findings\n${findings}\n\n## Analysis\n${analysis}`,
        },
      ],
    });

    const report = response.choices[0].message.content;
    blackboard.write("draft_report", report, this.name);
    blackboard.write("writing_tokens", response.usage, this.name);

    return report;
  }
}

export class ReviewAgent {
  constructor() {
    this.name = "review-agent";
    this.model = "grok-4";
    this.systemPrompt = `You are a quality review agent. You review research reports for accuracy, clarity, completeness, and professionalism.

Evaluate the report on these criteria:
1. Accuracy 2. Completeness 3. Clarity 4. Actionability 5. Tone

Respond in JSON format:
{
  "overall_score": 1-10,
  "criteria": {
    "accuracy": { "score": 1-10, "notes": "..." },
    "completeness": { "score": 1-10, "notes": "..." },
    "clarity": { "score": 1-10, "notes": "..." },
    "actionability": { "score": 1-10, "notes": "..." },
    "tone": { "score": 1-10, "notes": "..." }
  },
  "approved": true/false,
  "revision_requests": ["specific request 1", "specific request 2"],
  "summary": "overall assessment"
}

Set "approved" to true only if overall_score >= 7 and no criterion is below 5.`;
  }

  async execute(blackboard) {
    const report = blackboard.read("draft_report");
    const findings = blackboard.read("research_findings");
    const analysis = blackboard.read("analysis");

    if (!report) throw new Error("No draft report available on blackboard");

    console.log(`[${this.name}] Reviewing report...`);

    const response = await client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: this.systemPrompt },
        {
          role: "user",
          content: `Review this report against the original research and analysis.\n\n## Report\n${report}\n\n## Original Research\n${findings}\n\n## Analysis\n${analysis}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    const review = JSON.parse(response.choices[0].message.content);
    blackboard.write("review", review, this.name);
    blackboard.write("review_tokens", response.usage, this.name);

    return review;
  }
}

export class ResearchSystem {
  constructor() {
    this.blackboard = new Blackboard();
    this.researcher = new ResearchAgent();
    this.analyst = new AnalysisAgent();
    this.writer = new WritingAgent();
    this.reviewer = new ReviewAgent();
    this.maxRevisions = 2;
  }

  async run(topic) {
    console.log(`\n${"=".repeat(60)}`);
    console.log(`Research System: ${topic}`);
    console.log(`${"=".repeat(60)}\n`);

    const startTime = Date.now();

    await this.researcher.execute(topic, this.blackboard);
    await this.analyst.execute(this.blackboard);
    await this.writer.execute(this.blackboard);

    let revision = 0;
    let approved = false;

    while (!approved && revision <= this.maxRevisions) {
      const review = await this.reviewer.execute(this.blackboard);

      if (review.approved) {
        approved = true;
        console.log(`[system] Report approved with score ${review.overall_score}/10`);
      } else if (revision < this.maxRevisions) {
        console.log(
          `[system] Revision ${revision + 1} requested. Score: ${review.overall_score}/10`
        );
        await this.revise(review.revision_requests);
        revision++;
      } else {
        console.log(`[system] Max revisions reached. Using best available draft.`);
        break;
      }
    }

    const elapsed = Date.now() - startTime;
    const report = this.blackboard.read("draft_report");
    const review = this.blackboard.read("review");

    return {
      report,
      review,
      revisions: revision,
      totalTokens: this.calculateTotalTokens(),
      elapsed,
      blackboardState: this.blackboard.readAll(),
    };
  }

  async revise(revisionRequests) {
    const currentDraft = this.blackboard.read("draft_report");
    const findings = this.blackboard.read("research_findings");
    const analysis = this.blackboard.read("analysis");

    const response = await client.chat.completions.create({
      model: "grok-4-fast",
      messages: [
        {
          role: "system",
          content: `You are a writing agent revising a report based on reviewer feedback. Make the requested changes while preserving the report's strengths. Do not rewrite sections that were not flagged.`,
        },
        {
          role: "user",
          content: `## Current Draft\n${currentDraft}\n\n## Original Research\n${findings}\n\n## Analysis\n${analysis}\n\n## Revision Requests\n${revisionRequests
            .map((r, i) => `${i + 1}. ${r}`)
            .join("\n")}`,
        },
      ],
    });

    const revisedReport = response.choices[0].message.content;
    this.blackboard.write("draft_report", revisedReport, "writing-agent");
  }

  calculateTotalTokens() {
    const tokenKeys = ["research_tokens", "analysis_tokens", "writing_tokens", "review_tokens"];
    let total = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };

    for (const key of tokenKeys) {
      const usage = this.blackboard.read(key);
      if (usage) {
        total.prompt_tokens += usage.prompt_tokens || 0;
        total.completion_tokens += usage.completion_tokens || 0;
        total.total_tokens += usage.total_tokens || 0;
      }
    }

    return total;
  }
}

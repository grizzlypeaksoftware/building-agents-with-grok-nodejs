// Chapter 4 — Prompt Engineering for Grok
// Listing: Using PromptTemplate + createMessages with GrokClient
// (PromptTemplate class lives in shared/prompt-template.js)
// Run: node chapters/04-prompt-engineering/03-prompt-template-usage.js

import { PromptTemplate, createMessages } from "../../shared/prompt-template.js";
import { GrokClient } from "../../shared/grok-client.js";

const grok = new GrokClient();

// Define reusable templates
const codeReviewSystem = new PromptTemplate(
  `You are a {{language}} code reviewer specializing in {{focus_area}}.

RULES:
- Only flag issues relevant to {{focus_area}}
- Rate issues as CRITICAL, WARNING, or INFO
- If the code is solid, say so

The codebase uses {{framework}} and follows {{style_guide}} conventions.`,
  {
    defaults: {
      style_guide: "standard",
    },
    validators: {
      language: (v) =>
        ["javascript", "typescript", "python", "go", "rust"].includes(v.toLowerCase())
          ? null
          : "Unsupported language",
    },
  }
);

const codeReviewUser = new PromptTemplate(
  `Review the following {{language}} code:\n\n\`\`\`{{language}}\n{{code}}\n\`\`\``
);

async function reviewCode(code, options) {
  const vars = { code, ...options };
  const messages = createMessages(codeReviewSystem, codeReviewUser, vars);

  const result = await grok.chat(messages);
  return result.content;
}

async function main() {
  const review = await reviewCode(
    `
    app.get("/users/:id", async (req, res) => {
      const user = await db.query("SELECT * FROM users WHERE id = " + req.params.id);
      res.json(user.rows[0]);
    });
    `,
    {
      language: "javascript",
      focus_area: "security",
      framework: "Express.js",
    }
  );

  console.log(review);
}

main();

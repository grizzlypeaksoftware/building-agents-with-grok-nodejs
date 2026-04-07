// Chapter 3 — Structured Outputs and JSON Mode
// Listing: extract-agent.js — two-phase document extraction (classify, then extract)
// Run: node chapters/03-structured-outputs/06-extract-agent.js

import "dotenv/config";
import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

const client = new OpenAI({
  apiKey: process.env.XAI_API_KEY,
  baseURL: "https://api.x.ai/v1",
});

// --- Schema definitions ---

const ContactInfo = z.object({
  name: z.string(),
  email: z.nullable(z.string()),
  phone: z.nullable(z.string()),
  company: z.nullable(z.string()),
  title: z.nullable(z.string()),
});

const MeetingNotes = z.object({
  title: z.string().describe("Meeting title or topic"),
  date: z.nullable(z.string()).describe("Meeting date in YYYY-MM-DD format, or null if not mentioned"),
  attendees: z.array(z.string()),
  key_decisions: z.array(z.string()),
  action_items: z.array(
    z.object({
      task: z.string(),
      owner: z.nullable(z.string()),
      deadline: z.nullable(z.string()),
    })
  ),
  summary: z.string(),
});

const InvoiceData = z.object({
  vendor: z.string(),
  invoice_number: z.nullable(z.string()),
  date: z.nullable(z.string()).describe("Invoice date in YYYY-MM-DD format"),
  due_date: z.nullable(z.string()).describe("Due date in YYYY-MM-DD format"),
  line_items: z.array(
    z.object({
      description: z.string(),
      quantity: z.number(),
      unit_price: z.number(),
      total: z.number(),
    })
  ),
  subtotal: z.number(),
  tax: z.number(),
  total: z.number(),
  currency: z.string(),
});

// --- Schema registry ---

const schemas = {
  contact: {
    schema: ContactInfo,
    name: "contact_info",
    systemPrompt:
      "Extract contact information from the text. If a field is not present, use null.",
  },
  meeting: {
    schema: MeetingNotes,
    name: "meeting_notes",
    systemPrompt:
      "Extract structured meeting notes from the text. Identify all decisions made, " +
      "action items with owners and deadlines, and provide a concise summary. " +
      "If a date is mentioned, format it as YYYY-MM-DD.",
  },
  invoice: {
    schema: InvoiceData,
    name: "invoice_data",
    systemPrompt:
      "Extract invoice data from the text. Calculate totals if not explicitly stated. " +
      "Format dates as YYYY-MM-DD. Use the appropriate currency code (USD, EUR, etc.).",
  },
};

// --- Detection schema ---

const DocumentType = z.object({
  type: z.enum(["contact", "meeting", "invoice", "unknown"]),
  confidence: z.number(),
  reasoning: z.string(),
});

// --- Core extraction logic ---

async function detectDocumentType(text) {
  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      {
        role: "system",
        content:
          "Classify the document type. Options: contact (business card, email signature, " +
          "contact details), meeting (meeting notes, minutes, agenda), invoice (bill, " +
          "receipt, invoice), unknown (doesn't match any type).",
      },
      { role: "user", content: text },
    ],
    response_format: zodResponseFormat(DocumentType, "document_type"),
    temperature: 0,
  });

  return DocumentType.parse(JSON.parse(response.choices[0].message.content));
}

async function extractData(text, type) {
  const config = schemas[type];
  if (!config) {
    throw new Error(`Unknown document type: ${type}`);
  }

  const response = await client.chat.completions.create({
    model: "grok-4-fast",
    messages: [
      { role: "system", content: config.systemPrompt },
      { role: "user", content: text },
    ],
    response_format: zodResponseFormat(config.schema, config.name),
    temperature: 0,
  });

  return config.schema.parse(JSON.parse(response.choices[0].message.content));
}

async function processDocument(text) {
  const detection = await detectDocumentType(text);
  console.log(
    `Detected type: ${detection.type} (confidence: ${(detection.confidence * 100).toFixed(0)}%)`
  );
  console.log(`Reasoning: ${detection.reasoning}`);

  if (detection.type === "unknown") {
    return {
      type: "unknown",
      confidence: detection.confidence,
      data: null,
      error: "Could not determine document type",
    };
  }

  const data = await extractData(text, detection.type);

  return {
    type: detection.type,
    confidence: detection.confidence,
    data,
  };
}

// --- Main ---

async function main() {
  const testDocuments = [
    {
      label: "Business Card",
      text: `
        Jane Rodriguez
        VP of Engineering
        Acme Corp
        jane.rodriguez@acmecorp.com
        (555) 867-5309
        San Francisco, CA
      `,
    },
    {
      label: "Meeting Notes",
      text: `
        Sprint Planning Meeting - March 15, 2026

        Attendees: Mike Chen, Sarah Park, David Kim, Lisa Wang

        We reviewed the Q2 roadmap. Key decisions:
        - Moving the auth redesign to Sprint 7 instead of Sprint 6
        - Approved the new caching layer proposal from David
        - Will hire two more backend engineers by end of April

        Action items:
        - Mike: Draft the auth migration plan by March 22
        - Sarah: Set up interviews for backend engineer candidates by March 18
        - David: Create a proof of concept for the Redis caching layer by March 25
        - Lisa: Update the Q2 timeline doc and share with stakeholders by March 17
      `,
    },
    {
      label: "Invoice",
      text: `
        INVOICE #INV-2026-0342
        From: CloudHost Pro Services
        Date: March 10, 2026
        Due: April 10, 2026

        Items:
        - Dedicated Server (March) — 2 units x $450.00 = $900.00
        - SSL Certificates — 5 units x $12.00 = $60.00
        - CDN Bandwidth (500GB) — 1 unit x $85.00 = $85.00
        - 24/7 Support Plan — 1 unit x $200.00 = $200.00

        Subtotal: $1,245.00
        Tax (8.5%): $105.83
        Total: $1,350.83
      `,
    },
  ];

  for (const doc of testDocuments) {
    console.log(`\n${"=".repeat(60)}`);
    console.log(`Processing: ${doc.label}`);
    console.log("=".repeat(60));

    const result = await processDocument(doc.text);

    console.log("\nExtracted data:");
    console.log(JSON.stringify(result.data, null, 2));
  }
}

main();

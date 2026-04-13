import Groq from "groq-sdk";
import { TestCaseDraft } from "./types";

// ── GitHub Models (OpenAI-compatible) helpers ────────────────────────────────

const GITHUB_ENDPOINT = "https://models.inference.ai.azure.com/chat/completions";
const GITHUB_TEXT_MODEL = "gpt-4o";

async function githubChat(
  pat: string,
  messages: object[],
  maxTokens: number,
  temperature?: number
): Promise<string> {
  const body: Record<string, unknown> = { model: GITHUB_TEXT_MODEL, messages, max_tokens: maxTokens };
  if (temperature !== undefined) body.temperature = temperature;

  const res = await fetch(GITHUB_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${pat}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) throw new Error(`GitHub Models error ${res.status}: ${await res.text()}`);
  const data = await res.json() as any;
  return data.choices?.[0]?.message?.content ?? "";
}

// ── Screenshot analysis ──────────────────────────────────────────────────────

export async function analyzeScreenshot(
  apiKey: string,
  imageBase64: string,
  mimeType: string,
  provider: "groq" | "github" = "groq"
): Promise<string> {
  const prompt = "You are an expert QA engineer. Analyze the following screenshot and produce a structured bug report. Include: Summary, Steps to Reproduce (if inferable), Expected Behaviour, Actual Behaviour, and any other observations. Be concise.";

  if (provider === "github") {
    return githubChat(apiKey, [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: `data:${mimeType};base64,${imageBase64}` } },
        ],
      },
    ], 1024);
  }

  // Groq
  const groq = new Groq({ apiKey });
  const completion = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: `data:${mimeType};base64,${imageBase64}` } },
        ],
      },
    ],
    max_tokens: 1024,
  });
  return completion.choices[0]?.message?.content ?? "No analysis produced.";
}

// ── Test case generation ─────────────────────────────────────────────────────

export async function generateTestCases(
  apiKey: string,
  ticket: { key: string; summary: string; description: string; storyPoints: number | null; issueType: string },
  provider: "groq" | "github" = "groq"
): Promise<TestCaseDraft[]> {
  const count = !ticket.storyPoints ? 3 : ticket.storyPoints <= 1 ? 2 : ticket.storyPoints <= 3 ? 4 : 6;

  const prompt = `You are a senior QA engineer. Generate exactly ${count} test cases for this Jira ticket.

Ticket: ${ticket.key} [${ticket.issueType}]
Summary: ${ticket.summary}
Description:
${ticket.description.slice(0, 3000)}

STRICT RULES:
1. Title naming convention: "Feature | Sub-Feature | Verify [specific action/behavior]"
2. priority: one of Critical, High, Medium, Low
3. type: one of Functional, API, Integration
4. Each step must have: step (string), data (string, can be empty), expectedResult (string)
5. precondition: newline-separated string of preconditions
6. tags: JSON array including the ticket key "${ticket.key}"

Return ONLY a raw JSON array with no markdown, no code fences, no explanation.
Schema: [{"title":"...","precondition":"...","priority":"High","type":"Functional","steps":[{"step":"...","data":"...","expectedResult":"..."}],"tags":["${ticket.key}"]}]`;

  let raw: string;

  if (provider === "github") {
    raw = await githubChat(
      apiKey,
      [{ role: "user", content: prompt }],
      4096,
      0.3
    );
  } else {
    const groq = new Groq({ apiKey });
    const completion = await groq.chat.completions.create({
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 4096,
      temperature: 0.3,
    });
    raw = completion.choices[0]?.message?.content ?? "[]";
  }

  const arrayMatch = raw.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try { return JSON.parse(arrayMatch[0]) as TestCaseDraft[]; } catch { /* fall through */ }
  }
  const objMatch = raw.match(/\{[\s\S]*\}/);
  if (objMatch) {
    try {
      const obj = JSON.parse(objMatch[0]);
      for (const val of Object.values(obj)) {
        if (Array.isArray(val)) return val as TestCaseDraft[];
      }
    } catch { /* fall through */ }
  }
  throw new Error("AI did not return valid JSON test cases");
}

// ── Connection tests ─────────────────────────────────────────────────────────

export async function testGroqConnection(groqApiKey: string): Promise<boolean> {
  const groq = new Groq({ apiKey: groqApiKey });
  const models = await groq.models.list();
  return Array.isArray((models as any)?.data);
}

export async function testGithubConnection(pat: string): Promise<boolean> {
  const res = await fetch("https://models.inference.ai.azure.com/models", {
    headers: { Authorization: `Bearer ${pat}` },
  });
  return res.ok;
}

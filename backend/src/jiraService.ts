import { Settings } from "./types";

/**
 * Minimal Jira Cloud REST API v2 helper.
 * Uses Basic auth (email + API token).
 */

function authHeader(settings: Settings): string {
  const token = Buffer.from(
    `${settings.jiraEmail}:${settings.jiraApiKey}`
  ).toString("base64");
  return `Basic ${token}`;
}

export async function testJiraConnection(settings: Settings): Promise<boolean> {
  const url = `${settings.jiraBaseUrl.replace(/\/+$/, "")}/rest/api/2/myself`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: authHeader(settings),
      Accept: "application/json",
    },
  });
  return res.ok;
}

export interface JiraTicketDetail {
  id: string;
  key: string;
  summary: string;
  description: string;
  storyPoints: number | null;
  issueType: string;
  status: string;
}

export async function getJiraTicket(settings: Settings, issueKey: string): Promise<JiraTicketDetail> {
  const base = settings.jiraBaseUrl.replace(/\/+$/, "");
  const res = await fetch(`${base}/rest/api/2/issue/${issueKey}`, {
    headers: { Authorization: authHeader(settings), Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Jira ${res.status}: ${await res.text()}`);

  const data = await res.json() as any;
  const f = data.fields;

  const desc = typeof f.description === "string"
    ? f.description
    : f.description?.content
      ? JSON.stringify(f.description)
      : "";

  const sp = f.story_points ?? f.customfield_10028 ?? f.customfield_10016 ?? f.customfield_10015 ?? null;

  return {
    id: data.id,
    key: data.key,
    summary: f.summary ?? "",
    description: desc,
    storyPoints: typeof sp === "number" ? sp : null,
    issueType: f.issuetype?.name ?? "Story",
    status: f.status?.name ?? "Open",
  };
}

export interface CreateIssueResult {
  key: string;
  url: string;
}

export async function createJiraIssue(
  settings: Settings,
  summary: string,
  description: string,
  environments: string[],
  screenshotBase64?: string,
  screenshotFilename?: string
): Promise<CreateIssueResult> {
  const base = settings.jiraBaseUrl.replace(/\/+$/, "");

  // 1. Create the issue
  const body = {
    fields: {
      project: { key: settings.jiraProject },
      summary,
      description,
      issuetype: { name: settings.jiraIssueType },
      customfield_10251: environments.map((env) => ({ value: env })),
    },
  };

  const createRes = await fetch(`${base}/rest/api/2/issue`, {
    method: "POST",
    headers: {
      Authorization: authHeader(settings),
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Failed to create Jira issue: ${createRes.status} – ${errText}`);
  }

  const created = (await createRes.json()) as { key: string; self: string };

  // 2. Attach screenshot if provided
  if (screenshotBase64 && screenshotFilename) {
    const boundary = "----BugReportEnhancerBoundary";
    const binaryData = Buffer.from(screenshotBase64, "base64");

    const bodyParts = [
      `--${boundary}\r\n`,
      `Content-Disposition: form-data; name="file"; filename="${screenshotFilename}"\r\n`,
      `Content-Type: application/octet-stream\r\n\r\n`,
    ];

    const header = Buffer.from(bodyParts.join(""));
    const footer = Buffer.from(`\r\n--${boundary}--\r\n`);
    const multipartBody = Buffer.concat([header, binaryData, footer]);

    await fetch(`${base}/rest/api/2/issue/${created.key}/attachments`, {
      method: "POST",
      headers: {
        Authorization: authHeader(settings),
        "X-Atlassian-Token": "no-check",
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
      },
      body: multipartBody,
    });
  }

  return {
    key: created.key,
    url: `${base}/browse/${created.key}`,
  };
}

import { Router, Request, Response } from "express";
import multer from "multer";
import { loadSettings, saveSettings } from "./settingsStore";
import { analyzeScreenshot, testGroqConnection, testGithubConnection, generateTestCases } from "./groqService";

import { testJiraConnection, createJiraIssue, getJiraTicket } from "./jiraService";
import { testAioConnection, getAioFolderId, createAioTestCase, listAioFolders } from "./aioService";
import { createLoan } from "./loanService";
import type { LoanPayload } from "./loanService";
import { Settings, TestCaseDraft } from "./types";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// ───── Settings ──────────────────────────────────────────────

router.get("/settings", (_req: Request, res: Response) => {
  const settings = loadSettings();
  // Mask sensitive keys for the frontend
  res.json({
    ...settings,
    jiraApiKey: settings.jiraApiKey ? "********" : "",
    groqApiKey: settings.groqApiKey ? "********" : "",
    aioAuthKey: settings.aioAuthKey ? "********" : "",
    losApiKey: settings.losApiKey ? "********" : "",
  });
});

router.get("/settings/raw", (_req: Request, res: Response) => {
  // Return full settings (used internally by frontend to pre-fill)
  res.json(loadSettings());
});

router.post("/settings", (req: Request, res: Response) => {
  const incoming = req.body as Partial<Settings>;
  const current = loadSettings();

  const updated: Settings = {
    jiraBaseUrl: incoming.jiraBaseUrl ?? current.jiraBaseUrl,
    jiraApiKey: incoming.jiraApiKey === "********" ? current.jiraApiKey : (incoming.jiraApiKey ?? current.jiraApiKey),
    jiraEmail: incoming.jiraEmail ?? current.jiraEmail,
    jiraProject: incoming.jiraProject ?? current.jiraProject,
    jiraIssueType: incoming.jiraIssueType ?? current.jiraIssueType,
    groqApiKey: incoming.groqApiKey === "********" ? current.groqApiKey : (incoming.groqApiKey ?? current.groqApiKey),
    githubPAT: incoming.githubPAT === "********" ? current.githubPAT : (incoming.githubPAT ?? current.githubPAT),
    aiProvider: incoming.aiProvider ?? current.aiProvider ?? "groq",
    aioAuthKey: incoming.aioAuthKey === "********" ? current.aioAuthKey : (incoming.aioAuthKey ?? current.aioAuthKey),
    losApiUrl: incoming.losApiUrl ?? current.losApiUrl,
    losApiKey: incoming.losApiKey === "********" ? current.losApiKey : (incoming.losApiKey ?? current.losApiKey),
  };

  saveSettings(updated);
  res.json({ success: true });
});

// ───── Test connections ──────────────────────────────────────

router.post("/test-jira", async (_req: Request, res: Response) => {
  try {
    const settings = loadSettings();
    const ok = await testJiraConnection(settings);
    res.json({ success: ok });
  } catch (err: any) {
    res.json({ success: false, error: err.message });
  }
});

router.post("/test-groq", async (_req: Request, res: Response) => {
  try {
    const settings = loadSettings();
    const ok = await testGroqConnection(settings.groqApiKey);
    res.json({ success: ok });
  } catch (err: any) {
    res.json({ success: false, error: err.message });
  }
});

router.post("/test-github", async (_req: Request, res: Response) => {
  try {
    const settings = loadSettings();
    if (!settings.githubPAT) {
      res.json({ success: false, error: "GitHub PAT is not configured." });
      return;
    }
    const ok = await testGithubConnection(settings.githubPAT);
    res.json({ success: ok, ...(ok ? {} : { error: "GitHub Models rejected the PAT." }) });
  } catch (err: any) {
    res.json({ success: false, error: err.message });
  }
});

router.post("/test-aio", async (_req: Request, res: Response) => {
  try {
    const settings = loadSettings();
    if (!settings.aioAuthKey) {
      res.json({ success: false, error: "AIO Auth Key is not configured." });
      return;
    }
    const ok = await testAioConnection(settings.aioAuthKey, settings.jiraProject || "LOWA");
    res.json({ success: ok, ...(ok ? {} : { error: "AIO rejected the auth key." }) });
  } catch (err: any) {
    res.json({ success: false, error: err.message });
  }
});

router.get("/aio-folders", async (req: Request, res: Response) => {
  try {
    const projectKey = req.query.projectKey as string;
    const settings = loadSettings();
    if (!settings.aioAuthKey) {
      res.status(400).json({ success: false, error: "AIO Auth Key is not configured." });
      return;
    }
    if (!projectKey) {
      res.status(400).json({ success: false, error: "projectKey is required." });
      return;
    }
    const folders = await listAioFolders(settings.aioAuthKey, projectKey.trim().toUpperCase());
    res.json({ success: true, folders });
  } catch (err: any) {
    res.json({ success: false, error: err.message, folders: [] });
  }
});

// ───── AIO Test Creator ───────────────────────────────────

router.post("/generate-test-cases", async (req: Request, res: Response) => {
  try {
    const { jiraId } = req.body as { jiraId: string };
    const settings = loadSettings();

    const provider = settings.aiProvider ?? "groq";
    const apiKey = provider === "github" ? settings.githubPAT : settings.groqApiKey;
    if (!apiKey) {
      res.status(400).json({ success: false, error: provider === "github" ? "GitHub PAT is not configured." : "Groq API key is not configured." });
      return;
    }

    const ticket = await getJiraTicket(settings, jiraId.trim().toUpperCase());
    const drafts = await generateTestCases(apiKey, ticket, provider);

    res.json({
      success: true,
      drafts,
      ticket: { id: ticket.id, key: ticket.key, summary: ticket.summary },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post("/create-aio-test-cases", async (req: Request, res: Response) => {
  try {
    const { projectKey, folderName, folderId: folderIdFromBody, jiraTicketId, drafts } = req.body as {
      projectKey: string;
      folderName: string;
      folderId?: number;
      jiraTicketId: string;
      drafts: TestCaseDraft[];
    };
    const settings = loadSettings();

    if (!settings.aioAuthKey) {
      res.status(400).json({ success: false, error: "AIO Auth Key is not configured." });
      return;
    }

    // Use folder ID from frontend (selected from dropdown) to avoid a second lookup
    let resolvedFolderId: number | null = folderIdFromBody ?? null;
    if (!resolvedFolderId) {
      resolvedFolderId = await getAioFolderId(settings.aioAuthKey, projectKey, folderName);
    }
    if (!resolvedFolderId) {
      res.status(400).json({ success: false, error: `Folder "${folderName}" not found in AIO project ${projectKey}.` });
      return;
    }

    const results: { key: string; id: string }[] = [];
    for (const draft of drafts) {
      const result = await createAioTestCase(settings.aioAuthKey, projectKey, resolvedFolderId, jiraTicketId, draft);
      results.push(result);
    }

    res.json({ success: true, results });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ───── Analyze + Push ────────────────────────────────────────

// Step 1: Analyze screenshot with AI only (no Jira yet)
router.post(
  "/analyze",
  upload.single("screenshot"),
  async (req: Request, res: Response) => {
    try {
      const settings = loadSettings();

      const provider = settings.aiProvider ?? "groq";
      const apiKey = provider === "github" ? settings.githubPAT : settings.groqApiKey;
      if (!apiKey) {
        res.status(400).json({ error: provider === "github" ? "Please configure GitHub PAT first." : "Please configure Groq API key first." });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: "No screenshot provided." });
        return;
      }

      const additionalNotes: string = req.body.additionalNotes ?? "";
      const base64 = file.buffer.toString("base64");
      const mimeType = file.mimetype;

      const analysis = await analyzeScreenshot(apiKey, base64, mimeType, provider);

      const summaryLine = analysis.split("\n").find((l) => l.trim().length > 0) ?? "Bug from Screenshot";
      const summary = summaryLine.replace(/^#+\s*/, "").replace(/\*+/g, "").trim();
      const safeSummary = summary.length > 200 ? summary.slice(0, 200) : summary;

      const modelLabel = provider === "github" ? "GitHub Models (GPT-4o)" : "Llama Scout";
      const description =
        `*AI Analysis (${modelLabel}):*\n${analysis}` +
        (additionalNotes ? `\n\n*Additional Notes:*\n${additionalNotes}` : "");

      res.json({ success: true, summary: safeSummary, description });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Step 2: Push reviewed/edited bug report to Jira
router.post(
  "/push-to-jira",
  upload.single("screenshot"),
  async (req: Request, res: Response) => {
    try {
      const settings = loadSettings();

      if (!settings.jiraApiKey) {
        res.status(400).json({ error: "Please configure Jira settings first." });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: "No screenshot provided." });
        return;
      }

      const summary: string = req.body.summary ?? "Bug from Screenshot";
      const description: string = req.body.description ?? "";
      let environments: string[] = [];
      try {
        environments = JSON.parse(req.body.environments ?? "[]");
      } catch {
        environments = [];
      }

      const base64 = file.buffer.toString("base64");

      const result = await createJiraIssue(
        settings,
        summary,
        description,
        environments,
        base64,
        file.originalname || "screenshot.png"
      );

      res.json({ success: true, jiraKey: result.key, jiraUrl: result.url });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post("/create-loan", async (req: Request, res: Response) => {
  try {
    const settings = loadSettings();
    if (!settings.losApiUrl) {
      res.status(400).json({ success: false, error: "LOS API URL is not configured in Settings." });
      return;
    }
    if (!settings.losApiKey) {
      res.status(400).json({ success: false, error: "LOS API Key is not configured in Settings." });
      return;
    }
    const payload = req.body as LoanPayload;
    const result = await createLoan(settings.losApiUrl, settings.losApiKey, payload);
    res.json({ success: true, loanId: result.loanId, loanGUID: result.loanGUID });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

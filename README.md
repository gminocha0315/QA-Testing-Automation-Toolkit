# QA Testing Automation Toolkit

A local web application that automates repetitive QA tasks — from writing bug reports to generating test cases — by combining AI with Jira and AIO Test Management.

## Tools

### 1. Bug Report Enhancer
Drag and drop a screenshot, let AI analyze it, review and edit the generated bug report, then push it directly to Jira as a ticket with the screenshot attached.

**How it works:**
1. Drag & drop (or click to browse) a screenshot
2. Select the environment(s) — Dev, Test, UAT, Prod
3. Optionally add additional notes
4. Click **Analyze Screenshot** — Groq Llama 4 Scout reads the image and generates a structured bug report
5. Review and edit the **Summary** and **Description** on screen
6. Click **Push to Jira** — ticket is created with the screenshot attached

---

### 2. AIO Test Creator
Fetch a Jira ticket, let AI generate structured test cases, review and edit them, then push directly into AIO Test Management.

**How it works:**
1. Enter a **Jira ticket ID** (e.g. `PROJ-1234`)
2. Enter the **AIO Project Key** — folders load automatically from AIO TCMS
3. Select the **folder** where test cases should be saved
4. Click **Generate Test Cases** — AI reads the ticket and produces structured test cases with title, preconditions, step-by-step actions, test data, expected results, priority, type, and tags
5. Review each test case — expand, edit inline, deselect any you don't want
6. Click **Create in AIO** — all selected test cases are pushed to AIO TCMS in one go

**Test case count scales with story points:**
| Story Points | Test Cases Generated |
|---|---|
| Not set | 3 |
| 1 | 2 |
| 2 – 3 | 4 |
| 4+ | 6 |

---

## Architecture

```
frontend/   →  React + TypeScript (Vite, port 3000)
backend/    →  Express + TypeScript (port 4000)
```

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or higher
- A [Jira Cloud](https://www.atlassian.com/software/jira) account with API token
- A [Groq](https://console.groq.com) account (free) for AI
- An [AIO Test Management](https://www.aiojiraapps.com/) account (for AIO Test Creator)

### 1. Clone the repo

```bash
git clone https://github.com/gminocha0315/QA-Testing-Automation-Toolkit.git
cd QA-Testing-Automation-Toolkit
```

### 2. Set up settings

```bash
cp backend/settings.example.json backend/settings.json
```

Open `backend/settings.json` and fill in your values:

```json
{
  "jiraBaseUrl": "https://your-domain.atlassian.net",
  "jiraApiKey": "your-jira-api-token",
  "jiraEmail": "you@company.com",
  "jiraProject": "YOUR_PROJECT_KEY",
  "jiraIssueType": "Bug",
  "groqApiKey": "gsk_...",
  "aioAuthKey": "your-aio-auth-key"
}
```

**Where to get each key:**

| Key | Where to get it |
|---|---|
| `jiraBaseUrl` | Your Atlassian domain, e.g. `https://mycompany.atlassian.net` |
| `jiraApiKey` | [id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens) → Create API token |
| `jiraEmail` | The email associated with your Atlassian account |
| `jiraProject` | Your Jira project key (e.g. `PROJ`) |
| `jiraIssueType` | Usually `Bug` |
| `groqApiKey` | [console.groq.com](https://console.groq.com) → API Keys → Create key (free) |
| `aioAuthKey` | AIO TCMS → Profile → API Key |

> **Note:** `settings.json` is in `.gitignore` — your keys will never be committed.

### 3. Install and run the backend

```bash
cd backend
npm install
npm run dev
```

Backend starts on **http://localhost:4000**

### 4. Install and run the frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend starts on **http://localhost:3000**

### 5. Verify connections

Open **http://localhost:3000 → Settings** and click:
- **Test Jira Connection** — should show green
- **Test Groq Connection** — should show green
- **Test AIO Connection** — should show green (requires AIO key + valid project key)

---

## Tech Stack

- **Frontend:** React 18, React Router, TypeScript, Vite
- **Backend:** Express, TypeScript, Groq SDK, Jira REST API v2, AIO TCMS API
- **AI Model:** `meta-llama/llama-4-scout-17b-16e-instruct` (Llama 4 Scout 17B) via Groq

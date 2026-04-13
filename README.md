# Bug Report Enhancer

A local web application that lets you drag-and-drop a screenshot, analyzes it using **Groq Llama Scout** (vision model), and automatically creates a **Jira** bug ticket with the extracted description and the screenshot attached.

## Architecture

```
frontend/   →  React + TypeScript (Vite, port 3000)
backend/    →  Express + TypeScript (port 4000)
```

## Quick Start

### 1. Backend

```bash
cd backend
npm install
npm run dev
```

The backend starts on **http://localhost:4000**.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend starts on **http://localhost:3000** and proxies `/api` calls to the backend.

### 3. Configure

Open http://localhost:3000 → click **Settings** and fill in:

| Field | Description |
|---|---|
| Project | Jira project key (e.g. `VWO`) |
| API Key | Jira API token |
| Jira Connection URL | e.g. `https://your-domain.atlassian.net` |
| Issue Type | e.g. `Bug` |
| Email | Email used with your Jira account |
| GROQ API Key | Key from https://console.groq.com |

Click **Save**, then use **Test Jira Connection** / **Test Groq Connection** to verify.

### 4. Use

1. Drag & drop (or click to browse) a screenshot on the main page.
2. Optionally add **Additional Notes**.
3. Click **Analyze and Push to Jira**.
4. The screenshot is sent to Groq Llama Scout for analysis, then a Jira ticket is created with the analysis + screenshot attached.

## Tech Stack

- **Frontend:** React 18, React Router, TypeScript, Vite
- **Backend:** Express, TypeScript, Groq SDK (Llama 4 Scout 17B), Jira REST API v2
- **AI Model:** `meta-llama/llama-4-scout-17b-16e-instruct` via Groq

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchJSON } from "../api";

interface Settings {
  jiraBaseUrl: string;
  jiraApiKey: string;
  jiraEmail: string;
  jiraProject: string;
  jiraIssueType: string;
  groqApiKey: string;
  aioAuthKey: string;
}

const EMPTY: Settings = {
  jiraBaseUrl: "",
  jiraApiKey: "",
  jiraEmail: "",
  jiraProject: "",
  jiraIssueType: "Bug",
  groqApiKey: "",
  aioAuthKey: "",
};

export default function SettingsPage() {
  const [form, setForm] = useState<Settings>(EMPTY);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [testingJira, setTestingJira] = useState(false);
  const [testingGroq, setTestingGroq] = useState(false);
  const [testingAio, setTestingAio] = useState(false);

  useEffect(() => {
    fetchJSON<Settings>("/settings/raw").then(setForm).catch(() => {});
  }, []);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 6000);
  };

  const handleChange = (field: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const response = await fetchJSON<{ success: boolean }>("/settings", {
        method: "POST",
        body: JSON.stringify(form),
      });
      if (response.success) {
        showToast("success", "Settings saved successfully!");
      } else {
        showToast("error", "Failed to save settings.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast("error", `Save failed: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  const testJira = async () => {
    setTestingJira(true);
    try {
      await fetchJSON("/settings", { method: "POST", body: JSON.stringify(form) });
      const res = await fetchJSON<{ success: boolean; error?: string }>("/test-jira", {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (res.success) {
        showToast("success", "Jira connection successful!");
      } else {
        showToast("error", `Jira connection failed: ${res.error ?? "Unknown error"}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast("error", `Jira test failed: ${msg}`);
    } finally {
      setTestingJira(false);
    }
  };

  const testGroq = async () => {
    setTestingGroq(true);
    try {
      await fetchJSON("/settings", { method: "POST", body: JSON.stringify(form) });
      const res = await fetchJSON<{ success: boolean; error?: string }>("/test-groq", {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (res.success) {
        showToast("success", "Groq connection successful!");
      } else {
        showToast("error", `Groq connection failed: ${res.error ?? "Unknown error"}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast("error", `Groq test failed: ${msg}`);
    } finally {
      setTestingGroq(false);
    }
  };

  const testAio = async () => {
    setTestingAio(true);
    try {
      await fetchJSON("/settings", { method: "POST", body: JSON.stringify(form) });
      const res = await fetchJSON<{ success: boolean; error?: string }>("/test-aio", {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (res.success) {
        showToast("success", "AIO connection successful!");
      } else {
        showToast("error", `AIO connection failed: ${res.error ?? "Unknown error"}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast("error", `AIO test failed: ${msg}`);
    } finally {
      setTestingAio(false);
    }
  };

  return (
    <div className="page-container">
      <Link className="back-link" to="/">
        ← Back
      </Link>

      <div className="settings-header">
        <h1>Settings</h1>
      </div>

      <div className="settings-card">
        {/* Jira Section */}
        <div className="settings-section-title">1) JIRA Connection Details</div>

        <div className="field-group">
          <label>a) Project</label>
          <input value={form.jiraProject} onChange={handleChange("jiraProject")} placeholder="e.g. MYPROJECT" />
        </div>

        <div className="field-group">
          <label>b) API Key (Token)</label>
          <input
            type="password"
            value={form.jiraApiKey}
            onChange={handleChange("jiraApiKey")}
            placeholder="Jira API Token"
          />
        </div>

        <div className="field-group">
          <label>c) Jira Connection URL</label>
          <input
            value={form.jiraBaseUrl}
            onChange={handleChange("jiraBaseUrl")}
            placeholder="https://your-domain.atlassian.net"
          />
        </div>

        <div className="field-group">
          <label>d) Issue Type</label>
          <input value={form.jiraIssueType} onChange={handleChange("jiraIssueType")} placeholder="Bug" />
        </div>

        <div className="field-group">
          <label>e) Email (for Jira auth)</label>
          <input
            type="email"
            value={form.jiraEmail}
            onChange={handleChange("jiraEmail")}
            placeholder="you@company.com"
          />
        </div>

        {/* Groq Section */}
        <div className="settings-section-title" style={{ marginTop: 24 }}>
          2) Groq API Key
        </div>

        <div className="field-group">
          <label>API Key</label>
          <input
            type="password"
            value={form.groqApiKey}
            onChange={handleChange("groqApiKey")}
            placeholder="gsk_..."
          />
        </div>

        {/* AIO Section */}
        <div className="settings-section-title" style={{ marginTop: 24 }}>
          3) AIO Auth Key
        </div>

        <div className="field-group">
          <label>Auth Key</label>
          <input
            type="password"
            value={form.aioAuthKey}
            onChange={handleChange("aioAuthKey")}
            placeholder="AIO Auth Key"
          />
        </div>

        {/* Actions */}
        <div className="settings-actions">
          <button className="btn btn-primary" onClick={saveSettings} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
          <button className="btn" onClick={testJira} disabled={testingJira}>
            {testingJira ? "Testing…" : "Test Jira Connection"}
          </button>
          <button className="btn" onClick={testGroq} disabled={testingGroq}>
            {testingGroq ? "Testing…" : "Test Groq Connection"}
          </button>
          <button className="btn" onClick={testAio} disabled={testingAio}>
            {testingAio ? "Testing…" : "Test AIO Connection"}
          </button>
        </div>

        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      </div>

      {toast && (
        <div className={`toast-fixed ${toast.type}`}>
          <span>{toast.message}</span>
          <button className="toast-dismiss" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

import { useState, useCallback, useRef, type DragEvent, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { postFormData } from "../api";

type PageStep = "upload" | "analyzing" | "review" | "pushing" | "done";

interface AnalyzeResult {
  success: boolean;
  summary: string;
  description: string;
  error?: string;
}

interface PushResult {
  success: boolean;
  jiraKey: string;
  jiraUrl: string;
  error?: string;
}

export default function HomePage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Upload step state
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [environments, setEnvironments] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);

  // Review step state
  const [pageStep, setPageStep] = useState<PageStep>("upload");
  const [editableSummary, setEditableSummary] = useState("");
  const [editableDescription, setEditableDescription] = useState("");

  // Done step state
  const [jiraKey, setJiraKey] = useState("");
  const [jiraUrl, setJiraUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback((f: File) => {
    setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
    setError(null);
  }, []);

  const onDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith("image/")) handleFile(f);
  }, [handleFile]);

  const onDragOver = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setDragOver(true); };
  const onDragLeave = () => setDragOver(false);
  const onClickZone = () => fileInputRef.current?.click();
  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  };
  const removeFile = () => { setFile(null); setPreview(null); };

  const toggleEnv = (env: string) => {
    setEnvironments(prev => prev.includes(env) ? prev.filter(e => e !== env) : [...prev, env]);
  };

  const handleAnalyze = async () => {
    if (!file) return;
    if (environments.length === 0) {
      setError("Please select at least one environment.");
      return;
    }
    setError(null);
    setPageStep("analyzing");

    try {
      const fd = new FormData();
      fd.append("screenshot", file);
      fd.append("additionalNotes", notes);

      const result = await postFormData<AnalyzeResult>("/analyze", fd);

      if (!result.success) throw new Error(result.error ?? "Analysis failed");

      setEditableSummary(result.summary);
      setEditableDescription(result.description);
      setPageStep("review");
    } catch (err: any) {
      setError(err.message);
      setPageStep("upload");
    }
  };

  const handlePushToJira = async () => {
    if (!file) return;
    setPageStep("pushing");
    setError(null);

    try {
      const fd = new FormData();
      fd.append("screenshot", file);
      fd.append("summary", editableSummary);
      fd.append("description", editableDescription);
      fd.append("environments", JSON.stringify(environments));

      const result = await postFormData<PushResult>("/push-to-jira", fd);

      if (!result.success) throw new Error(result.error ?? "Failed to create Jira ticket");

      setJiraKey(result.jiraKey);
      setJiraUrl(result.jiraUrl);
      setPageStep("done");
    } catch (err: any) {
      setError(err.message);
      setPageStep("review");
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setNotes("");
    setEnvironments([]);
    setEditableSummary("");
    setEditableDescription("");
    setJiraKey("");
    setJiraUrl("");
    setError(null);
    setPageStep("upload");
  };

  return (
    <div className="page-container">
      {/* Tool Selector Header */}
      <div className="tool-selector">
        <div className="tool-card active">Bug Report Enhancer</div>
        <button className="tool-card" onClick={() => navigate("/aio")}>AIO Test Creator</button>
        <button className="tool-card" onClick={() => navigate("/loan")}>Loan Diagnostic</button>
        <button className="btn-settings" onClick={() => navigate("/settings")}>Settings</button>
      </div>

      {/* ── UPLOAD STEP ── */}
      {(pageStep === "upload" || pageStep === "analyzing") && (
        <>
          <div
            className={`drop-zone ${dragOver ? "drag-over" : ""}`}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={onClickZone}
          >
            {preview ? (
              <>
                <img className="preview" src={preview} alt="Screenshot preview" />
                <button
                  className="remove-btn"
                  onClick={e => { e.stopPropagation(); removeFile(); }}
                >
                  ×
                </button>
              </>
            ) : (
              <p>Drag and Drop Option — or click to browse</p>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onFileChange} />
          </div>

          <div className="env-section">
            <span className="env-label">Environment(s):</span>
            <div className="env-checkboxes">
              {["Dev", "Test", "UAT", "Prod"].map(env => (
                <label key={env} className="env-checkbox">
                  <input type="checkbox" checked={environments.includes(env)} onChange={() => toggleEnv(env)} />
                  {env}
                </label>
              ))}
            </div>
          </div>

          <textarea
            className="notes-area"
            placeholder="Additional Notes"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            disabled={pageStep === "analyzing"}
          />

          {error && <div className="status-box error"><p>{error}</p></div>}

          <button
            className="btn-analyze"
            disabled={!file || pageStep === "analyzing"}
            onClick={handleAnalyze}
          >
            {pageStep === "analyzing" ? "Analyzing Screenshot…" : "Analyze Screenshot"}
          </button>
        </>
      )}

      {/* ── REVIEW STEP ── */}
      {(pageStep === "review" || pageStep === "pushing") && (
        <div className="aio-form-card" style={{ gap: 20 }}>
          <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#e2e8f0" }}>
            Review Bug Report
          </h3>

          {preview && (
            <img
              src={preview}
              alt="Screenshot"
              style={{ maxWidth: "100%", maxHeight: 220, objectFit: "contain", borderRadius: 8, border: "1px solid #2d3748" }}
            />
          )}

          <div className="field-group">
            <label>Summary</label>
            <input
              value={editableSummary}
              onChange={e => setEditableSummary(e.target.value)}
              disabled={pageStep === "pushing"}
              style={{ fontWeight: 500 }}
            />
          </div>

          <div className="field-group">
            <label>Description</label>
            <textarea
              value={editableDescription}
              onChange={e => setEditableDescription(e.target.value)}
              disabled={pageStep === "pushing"}
              rows={12}
              style={{
                width: "100%",
                background: "#1a1f2e",
                color: "#e2e8f0",
                border: "1px solid #2d3748",
                borderRadius: 8,
                padding: "10px 12px",
                fontSize: "0.9rem",
                fontFamily: "inherit",
                lineHeight: 1.6,
                resize: "vertical",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div className="env-section" style={{ marginTop: 0 }}>
            <span className="env-label">Environment(s):</span>
            <div className="env-checkboxes">
              {["Dev", "Test", "UAT", "Prod"].map(env => (
                <label key={env} className="env-checkbox">
                  <input
                    type="checkbox"
                    checked={environments.includes(env)}
                    onChange={() => toggleEnv(env)}
                    disabled={pageStep === "pushing"}
                  />
                  {env}
                </label>
              ))}
            </div>
          </div>

          {error && <div className="status-box error"><p>{error}</p></div>}

          <div style={{ display: "flex", gap: 12 }}>
            <button
              className="btn"
              onClick={() => setPageStep("upload")}
              disabled={pageStep === "pushing"}
              style={{ flex: 1 }}
            >
              Back
            </button>
            <button
              className="btn-analyze"
              onClick={handlePushToJira}
              disabled={!editableSummary.trim() || environments.length === 0 || pageStep === "pushing"}
              style={{ flex: 2 }}
            >
              {pageStep === "pushing" ? "Creating Jira Ticket…" : "Push to Jira"}
            </button>
          </div>
        </div>
      )}

      {/* ── DONE STEP ── */}
      {pageStep === "done" && (
        <div className="aio-done">
          <div className="aio-success-icon">✓</div>
          <h2>Jira Ticket Created!</h2>
          <div className="aio-created-keys">
            <span className="aio-key-badge">{jiraKey}</span>
          </div>
          <a
            href={jiraUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ display: "inline-block", marginBottom: 12, textDecoration: "none" }}
          >
            Open in Jira →
          </a>
          <button className="btn btn-primary" onClick={reset}>
            Report Another Bug
          </button>
        </div>
      )}
    </div>
  );
}

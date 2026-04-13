import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchJSON } from "../api";

interface TestCaseStep {
  step: string;
  data: string;
  expectedResult: string;
}

interface TestCaseDraft {
  title: string;
  precondition: string;
  priority: string;
  type: string;
  steps: TestCaseStep[];
  tags: string[];
}

interface GenerateResult {
  success: boolean;
  drafts: TestCaseDraft[];
  ticket: { id: string; key: string; summary: string };
  error?: string;
}

interface CreateResult {
  success: boolean;
  results: { key: string; id: string }[];
  error?: string;
}

type PageStep = "form" | "generating" | "review" | "creating" | "done";

const PRIORITY_COLOR: Record<string, string> = {
  critical: "#ff4757",
  high: "#ff6b35",
  medium: "#ffa502",
  low: "#2ed573",
};

const TYPE_COLOR: Record<string, string> = {
  api: "#5352ed",
  integration: "#1e90ff",
  functional: "#667eea",
  unit: "#a29bfe",
  performance: "#fd79a8",
  security: "#e17055",
};

const PRIORITIES = ["Critical", "High", "Medium", "Low"];
const TYPES = ["Functional", "API", "Integration", "Unit", "Performance", "Security"];

export default function AioTestCreatorPage() {
  const navigate = useNavigate();

  const [jiraId, setJiraId] = useState("");
  const [projectKey, setProjectKey] = useState("");
  const [folderName, setFolderName] = useState("");
  const [folders, setFolders] = useState<{ name: string; id: number }[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [foldersLoading, setFoldersLoading] = useState(false);
  const [foldersError, setFoldersError] = useState<string | null>(null);

  const [pageStep, setPageStep] = useState<PageStep>("form");
  const [drafts, setDrafts] = useState<TestCaseDraft[]>([]);
  const [ticket, setTicket] = useState<{ id: string; key: string; summary: string } | null>(null);
  const [selected, setSelected] = useState<boolean[]>([]);
  const [expanded, setExpanded] = useState<boolean[]>([]);
  const [editing, setEditing] = useState<boolean[]>([]);
  const [createdKeys, setCreatedKeys] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (projectKey.trim().length < 2) {
      setFolders([]);
      setFoldersError(null);
      return;
    }
    setFoldersLoading(true);
    setFoldersError(null);
    const timer = setTimeout(async () => {
      try {
        const res = await fetchJSON<{ success: boolean; folders: { name: string; id: number }[]; error?: string }>(
          `/aio-folders?projectKey=${encodeURIComponent(projectKey.trim())}`
        );
        if (res.success) {
          setFolders(res.folders);
          setSelectedFolderId(null);
          setFolderName("");
        } else {
          setFoldersError(res.error ?? "Could not load folders");
          setFolders([]);
        }
      } catch {
        setFoldersError("Could not load folders");
        setFolders([]);
      } finally {
        setFoldersLoading(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [projectKey]);

  const generate = async () => {
    setPageStep("generating");
    setError(null);
    try {
      const res = await fetchJSON<GenerateResult>("/generate-test-cases", {
        method: "POST",
        body: JSON.stringify({ jiraId: jiraId.trim() }),
      });
      if (!res.success) throw new Error(res.error ?? "Generation failed");
      setDrafts(res.drafts);
      setTicket(res.ticket);
      setSelected(res.drafts.map(() => true));
      setExpanded(res.drafts.map(() => false));
      setEditing(res.drafts.map(() => false));
      setPageStep("review");
    } catch (err: any) {
      setError(err.message);
      setPageStep("form");
    }
  };

  const createInAio = async () => {
    const toCreate = drafts.filter((_, i) => selected[i]);
    if (!toCreate.length || !ticket) return;
    setPageStep("creating");
    setError(null);
    try {
      const res = await fetchJSON<CreateResult>("/create-aio-test-cases", {
        method: "POST",
        body: JSON.stringify({
          projectKey: projectKey.trim(),
          folderName: folderName.trim(),
          folderId: selectedFolderId ?? undefined,
          jiraTicketId: ticket.id,
          drafts: toCreate,
        }),
      });
      if (!res.success) throw new Error(res.error ?? "Creation failed");
      setCreatedKeys(res.results.map((r) => r.key ?? r.id ?? ""));
      setPageStep("done");
    } catch (err: any) {
      setError(err.message);
      setPageStep("review");
    }
  };

  const reset = () => {
    setPageStep("form");
    setDrafts([]);
    setTicket(null);
    setSelected([]);
    setExpanded([]);
    setEditing([]);
    setCreatedKeys([]);
    setError(null);
    setSelectedFolderId(null);
  };

  const toggleSelect = (i: number) =>
    setSelected((prev) => prev.map((v, idx) => (idx === i ? !v : v)));

  const toggleExpand = (i: number) =>
    setExpanded((prev) => prev.map((v, idx) => (idx === i ? !v : v)));

  const toggleEdit = (i: number) => {
    const entering = !editing[i];
    setEditing((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
    if (entering) setExpanded((prev) => prev.map((v, idx) => (idx === i ? true : v)));
  };

  const updateDraft = (i: number, field: keyof Omit<TestCaseDraft, "steps" | "tags">, value: string) =>
    setDrafts((prev) => prev.map((d, idx) => (idx === i ? { ...d, [field]: value } : d)));

  const updateStep = (di: number, si: number, field: keyof TestCaseStep, value: string) =>
    setDrafts((prev) =>
      prev.map((d, idx) =>
        idx !== di ? d : { ...d, steps: d.steps.map((s, sIdx) => (sIdx === si ? { ...s, [field]: value } : s)) }
      )
    );

  const addStep = (di: number) =>
    setDrafts((prev) =>
      prev.map((d, idx) =>
        idx !== di ? d : { ...d, steps: [...d.steps, { step: "", data: "", expectedResult: "" }] }
      )
    );

  const removeStep = (di: number, si: number) =>
    setDrafts((prev) =>
      prev.map((d, idx) =>
        idx !== di ? d : { ...d, steps: d.steps.filter((_, sIdx) => sIdx !== si) }
      )
    );

  const updateTags = (i: number, value: string) =>
    setDrafts((prev) =>
      prev.map((d, idx) =>
        idx !== i ? d : { ...d, tags: value.split(",").map((t) => t.trim()).filter(Boolean) }
      )
    );

  const selectedCount = selected.filter(Boolean).length;

  return (
    <div className="page-container">
      {/* Tool Selector Header */}
      <div className="tool-selector">
        <button className="tool-card" onClick={() => navigate("/")}>
          Bug Report Enhancer
        </button>
        <div className="tool-card active">AIO Test Creator</div>
        <button className="tool-card" onClick={() => navigate("/loan")}>Loan Diagnostic</button>
        <button className="btn-settings" onClick={() => navigate("/settings")}>
          Settings
        </button>
      </div>

      {/* ── FORM ── */}
      {(pageStep === "form" || pageStep === "generating") && (
        <div className="aio-form-card">
          <div className="field-group">
            <label>JIRA ID</label>
            <input
              value={jiraId}
              onChange={(e) => setJiraId(e.target.value)}
              placeholder="e.g. LOWA-9912"
              disabled={pageStep === "generating"}
            />
          </div>
          <div className="field-group">
            <label>Project Key</label>
            <input
              value={projectKey}
              onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
              placeholder="e.g. LOWA"
              disabled={pageStep === "generating"}
            />
          </div>
          <div className="field-group">
            <label>
              Folder Name
              {foldersLoading && <span className="folders-loading"> Loading…</span>}
            </label>
            {folders.length > 0 ? (
              <select
                className="aio-folder-select"
                value={folderName}
                onChange={(e) => {
                  const selected = folders.find((f) => f.name === e.target.value);
                  setFolderName(e.target.value);
                  setSelectedFolderId(selected?.id ?? null);
                }}
                disabled={pageStep === "generating"}
              >
                <option value="">— Select a folder —</option>
                {folders.map((f) => <option key={f.id} value={f.name}>{f.name}</option>)}
              </select>
            ) : (
              <input
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="Enter Project Key first to load folders"
                disabled={pageStep === "generating"}
              />
            )}
            {foldersError && <span className="folders-error">{foldersError}</span>}
          </div>

          {error && <div className="aio-error">{error}</div>}

          <button
            className="btn-analyze"
            onClick={generate}
            disabled={
              !jiraId.trim() ||
              !projectKey.trim() ||
              !folderName.trim() ||
              pageStep === "generating"
            }
          >
            {pageStep === "generating" ? "Generating Test Cases…" : "Generate Test Cases"}
          </button>
        </div>
      )}

      {/* ── REVIEW ── */}
      {pageStep === "review" && ticket && (
        <div className="aio-review">
          <div className="aio-ticket-info">
            <span className="aio-ticket-key">{ticket.key}</span>
            <span className="aio-ticket-summary">{ticket.summary}</span>
          </div>
          <p className="aio-review-hint">
            {drafts.length} test case{drafts.length !== 1 ? "s" : ""} generated. Select which to
            create, edit any details, then submit.
          </p>

          {drafts.map((tc, i) => (
            <div key={i} className={`tc-draft-card ${!selected[i] ? "tc-deselected" : ""}`}>
              {/* ── Card Header ── */}
              <div
                className="tc-card-header"
                onClick={() => !editing[i] && toggleExpand(i)}
                style={{ cursor: editing[i] ? "default" : "pointer" }}
              >
                <input
                  type="checkbox"
                  checked={selected[i]}
                  onChange={() => toggleSelect(i)}
                  onClick={(e) => e.stopPropagation()}
                  className="tc-checkbox"
                />

                {editing[i] ? (
                  <input
                    className="tc-title-input"
                    value={tc.title}
                    onChange={(e) => updateDraft(i, "title", e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <div className="tc-title">{tc.title}</div>
                )}

                <div className="tc-badges">
                  <span
                    className="tc-badge"
                    style={{ background: PRIORITY_COLOR[tc.priority?.toLowerCase()] ?? "#7777aa" }}
                  >
                    {tc.priority}
                  </span>
                  <span
                    className="tc-badge"
                    style={{ background: TYPE_COLOR[tc.type?.toLowerCase()] ?? "#667eea" }}
                  >
                    {tc.type}
                  </span>
                </div>

                <button
                  className={`btn-edit-tc ${editing[i] ? "btn-edit-tc--done" : ""}`}
                  onClick={(e) => { e.stopPropagation(); toggleEdit(i); }}
                >
                  {editing[i] ? "Done" : "Edit"}
                </button>

                {!editing[i] && (
                  <span className="tc-expand-icon">{expanded[i] ? "▲" : "▼"}</span>
                )}
              </div>

              {/* ── Card Body: Read-only ── */}
              {!editing[i] && expanded[i] && (
                <div className="tc-card-body">
                  {tc.precondition && (
                    <div className="tc-section">
                      <div className="tc-section-title">Preconditions</div>
                      <pre className="tc-pre">{tc.precondition}</pre>
                    </div>
                  )}
                  <div className="tc-section">
                    <div className="tc-section-title">Steps</div>
                    <div className="tc-table-wrap">
                      <table className="tc-steps-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Step</th>
                            <th>Test Data</th>
                            <th>Expected Result</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tc.steps.map((s, si) => (
                            <tr key={si}>
                              <td>{si + 1}</td>
                              <td>{s.step}</td>
                              <td>{s.data || "—"}</td>
                              <td>{s.expectedResult}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  {tc.tags.length > 0 && (
                    <div className="tc-section">
                      <div className="tc-section-title">Tags</div>
                      <div className="tc-tags">
                        {tc.tags.map((tag, ti) => (
                          <span key={ti} className="tc-tag">{tag}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── Card Body: Edit mode ── */}
              {editing[i] && (
                <div className="tc-card-body tc-edit-body">
                  {/* Priority + Type */}
                  <div className="tc-edit-row">
                    <div className="tc-edit-field-group">
                      <div className="tc-section-title">Priority</div>
                      <select
                        className="tc-edit-select"
                        value={tc.priority}
                        onChange={(e) => updateDraft(i, "priority", e.target.value)}
                      >
                        {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div className="tc-edit-field-group">
                      <div className="tc-section-title">Type</div>
                      <select
                        className="tc-edit-select"
                        value={tc.type}
                        onChange={(e) => updateDraft(i, "type", e.target.value)}
                      >
                        {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>

                  {/* Preconditions */}
                  <div className="tc-section">
                    <div className="tc-section-title">Preconditions</div>
                    <textarea
                      className="tc-edit-textarea"
                      value={tc.precondition}
                      onChange={(e) => updateDraft(i, "precondition", e.target.value)}
                      rows={3}
                      placeholder="Enter preconditions…"
                    />
                  </div>

                  {/* Steps */}
                  <div className="tc-section">
                    <div className="tc-section-title">Steps</div>
                    <div className="tc-table-wrap">
                      <table className="tc-steps-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Step</th>
                            <th>Test Data</th>
                            <th>Expected Result</th>
                            <th></th>
                          </tr>
                        </thead>
                        <tbody>
                          {tc.steps.map((s, si) => (
                            <tr key={si}>
                              <td>{si + 1}</td>
                              <td>
                                <textarea
                                  className="tc-step-input"
                                  value={s.step}
                                  onChange={(e) => updateStep(i, si, "step", e.target.value)}
                                  rows={2}
                                />
                              </td>
                              <td>
                                <textarea
                                  className="tc-step-input"
                                  value={s.data}
                                  onChange={(e) => updateStep(i, si, "data", e.target.value)}
                                  rows={2}
                                  placeholder="—"
                                />
                              </td>
                              <td>
                                <textarea
                                  className="tc-step-input"
                                  value={s.expectedResult}
                                  onChange={(e) => updateStep(i, si, "expectedResult", e.target.value)}
                                  rows={2}
                                />
                              </td>
                              <td>
                                <button
                                  className="tc-remove-step"
                                  onClick={() => removeStep(i, si)}
                                  title="Remove step"
                                  disabled={tc.steps.length <= 1}
                                >
                                  ×
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button className="tc-add-step" onClick={() => addStep(i)}>
                      + Add Step
                    </button>
                  </div>

                  {/* Tags */}
                  <div className="tc-section">
                    <div className="tc-section-title">
                      Tags <span className="tc-field-hint">(comma-separated)</span>
                    </div>
                    <input
                      className="tc-edit-input"
                      value={tc.tags.join(", ")}
                      onChange={(e) => updateTags(i, e.target.value)}
                      placeholder="e.g. LOWA-1234, regression, smoke"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}

          {error && <div className="aio-error" style={{ marginTop: 12 }}>{error}</div>}

          <div className="aio-review-actions">
            <button className="btn" onClick={reset}>Back</button>
            <button className="btn" onClick={generate}>Regenerate</button>
            <button
              className="btn btn-primary"
              onClick={createInAio}
              disabled={selectedCount === 0}
            >
              Create {selectedCount} Test Case{selectedCount !== 1 ? "s" : ""} in AIO
            </button>
          </div>
        </div>
      )}

      {/* ── CREATING ── */}
      {pageStep === "creating" && (
        <div className="aio-loading">
          <div className="aio-spinner" />
          <p>Creating test cases in AIO…</p>
        </div>
      )}

      {/* ── DONE ── */}
      {pageStep === "done" && (
        <div className="aio-done">
          <div className="aio-success-icon">✓</div>
          <h2>Test Cases Created!</h2>
          <div className="aio-created-keys">
            {createdKeys.map((key, i) => (
              <span key={i} className="aio-key-badge">{key}</span>
            ))}
          </div>
          <button className="btn btn-primary" onClick={reset}>
            Create More
          </button>
        </div>
      )}
    </div>
  );
}

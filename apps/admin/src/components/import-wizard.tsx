"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminFetch } from "@/lib/api";

interface ImportRowError {
  row: number;
  field: string;
  message: string;
}

interface ImportDuplicate {
  row: number;
  reason: "batch" | "existing";
  message: string;
}

interface Preview {
  dryRun: true;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  duplicates: ImportDuplicate[];
  errors: ImportRowError[];
  preview: Array<{
    row: number;
    topic: string;
    stem: string;
    difficulty: string;
    correct: string;
  }>;
}

interface ImportResult {
  jobId: string;
  status: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  duplicates: ImportDuplicate[];
  errors: ImportRowError[];
}

interface ImportJob {
  id: string;
  fileName: string;
  status: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  createdAt: string;
  finishedAt: string | null;
}

const TEMPLATE =
  "topic,stem,option_a,option_b,option_c,option_d,correct,explanation,difficulty,subtopic,language,translation_stem,translation_explanation,estimated_seconds,source_title,source_url,source_publisher,source_year,tags";

export function ImportWizard() {
  const [fileName, setFileName] = useState("");
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"preview" | "commit" | null>(null);

  const loadJobs = useCallback(async () => {
    try {
      const data = await adminFetch<{ jobs: ImportJob[] }>("/admin/imports");
      setJobs(data.jobs);
    } catch {
      // The history panel is optional; errors already surface through the actions below.
    }
  }, []);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  async function readFile(file: File | null) {
    setError(null);
    setPreview(null);
    setResult(null);
    if (!file) {
      setFileName("");
      setCsv("");
      return;
    }
    if (file.size > 1_500_000) {
      setError("Keep the CSV under 1.5 MB (up to 2,000 rows).");
      return;
    }
    setFileName(file.name);
    setCsv(await file.text());
  }

  async function run(mode: "preview" | "commit") {
    if (!csv.trim()) {
      setError("Choose a CSV file first.");
      return;
    }
    if (mode === "commit" && !window.confirm("Create draft questions from these rows?")) return;
    setBusy(mode);
    setError(null);
    try {
      const body = JSON.stringify({
        fileName: fileName || "questions.csv",
        csv,
        dryRun: mode === "preview",
      });
      if (mode === "preview") {
        const data = await adminFetch<Preview>("/admin/imports/preview", {
          method: "POST",
          body,
        });
        setPreview(data);
      } else {
        const data = await adminFetch<ImportResult>("/admin/imports", {
          method: "POST",
          body,
        });
        setResult(data);
        setPreview(null);
        await loadJobs();
      }
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.message : "Import request failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="card" style={{ marginTop: "1rem" }}>
      <div className="stack" style={{ justifyContent: "space-between" }}>
        <h2>Bulk import</h2>
        <span className="badge">CSV · draft only</span>
      </div>
      <p className="muted">
        Validate a spreadsheet first, then create drafts. Nothing is published by an import;
        publishing still needs a reviewer. Up to 2,000 rows per file. Rows that repeat a question
        already in the bank (or an earlier row) are skipped.
      </p>

      <details style={{ marginBottom: "0.9rem" }}>
        <summary className="muted" style={{ cursor: "pointer" }}>
          Required columns
        </summary>
        <p className="muted" style={{ fontFamily: "monospace", fontSize: "0.75rem" }}>
          {TEMPLATE}
        </p>
        <p className="muted">
          <code>topic</code> accepts a topic slug, or <code>examSlug:topicSlug</code> when the slug
          exists in more than one exam. <code>correct</code> is A–D. <code>difficulty</code> is
          EASY, MEDIUM or HARD. Translation and source columns are optional.
        </p>
      </details>

      {error ? <div className="alert">{error}</div> : null}

      <div className="field">
        <label htmlFor="import-file">CSV file</label>
        <input
          id="import-file"
          className="input"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => void readFile(event.target.files?.[0] ?? null)}
          disabled={busy !== null}
        />
      </div>

      <div className="stack" style={{ marginTop: "0.8rem", flexWrap: "wrap" }}>
        <button
          className="btn"
          type="button"
          onClick={() => void run("preview")}
          disabled={busy !== null || !csv}
        >
          {busy === "preview" ? "Validating…" : "Validate"}
        </button>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => void run("commit")}
          disabled={busy !== null || !csv}
        >
          {busy === "commit" ? "Importing…" : "Import drafts"}
        </button>
        {csv ? (
          <span className="muted">
            {fileName || "questions.csv"} · {(csv.length / 1024).toFixed(1)} KB
          </span>
        ) : null}
      </div>

      {preview ? (
        <div style={{ marginTop: "1rem" }}>
          <div className="stack" style={{ flexWrap: "wrap" }}>
            <span className="badge success">{preview.validRows} valid</span>
            <span className="badge">{preview.invalidRows} rows with errors</span>
            {preview.duplicateRows > 0 ? (
              <span className="badge">{preview.duplicateRows} duplicates skipped</span>
            ) : null}
            <span className="muted">{preview.totalRows} data rows</span>
          </div>

          {preview.preview.length > 0 ? (
            <table className="table" style={{ marginTop: "0.8rem" }}>
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Topic</th>
                  <th>Stem</th>
                  <th>Answer</th>
                </tr>
              </thead>
              <tbody>
                {preview.preview.map((row) => (
                  <tr key={row.row}>
                    <td>{row.row}</td>
                    <td>{row.topic}</td>
                    <td>{row.stem}</td>
                    <td>
                      {row.correct} · {row.difficulty}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}

          {preview.duplicates.length > 0 ? (
            <>
              <h3 style={{ marginTop: "1rem" }}>Duplicates skipped</h3>
              <table className="table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.duplicates.map((duplicate) => (
                    <tr key={`dup-${duplicate.row}`}>
                      <td>{duplicate.row}</td>
                      <td>{duplicate.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {preview.errors.length > 0 ? (
            <>
              <h3 style={{ marginTop: "1rem" }}>Rows to fix</h3>
              <table className="table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Field</th>
                    <th>Problem</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.errors.map((rowError, index) => (
                    <tr key={`${rowError.row}-${rowError.field}-${index}`}>
                      <td>{rowError.row}</td>
                      <td>{rowError.field}</td>
                      <td>{rowError.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}
        </div>
      ) : null}

      {result ? (
        <div className="alert success" style={{ marginTop: "1rem" }}>
          Imported {result.validRows} draft questions ({result.invalidRows} rows skipped
          {result.duplicateRows > 0 ? `, ${result.duplicateRows} duplicates` : ""}). Job{" "}
          {result.jobId.slice(0, 8)} is {result.status.toLowerCase()}.
        </div>
      ) : null}

      <h3 style={{ marginTop: "1.4rem" }}>Recent imports</h3>
      {jobs.length === 0 ? (
        <p className="muted">No imports yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>File</th>
              <th>Status</th>
              <th>Rows</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td>{job.fileName}</td>
                <td>
                  <span className={`badge ${job.status === "COMPLETED" ? "success" : ""}`}>
                    {job.status.replace(/_/g, " ")}
                  </span>
                </td>
                <td>
                  {job.validRows}/{job.totalRows}
                  {job.invalidRows > 0 ? (
                    <div className="muted">{job.invalidRows} skipped</div>
                  ) : null}
                </td>
                <td className="muted">{new Date(job.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

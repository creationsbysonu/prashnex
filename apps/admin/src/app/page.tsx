"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminFetch } from "@/lib/api";
import { ImportWizard } from "@/components/import-wizard";

interface Me {
  id: string;
  email: string;
  displayName: string;
  roles: string[];
}

interface Overview {
  users: number;
  newUsers7d: number;
  disabledUsers: number;
  activeUsers24h: number;
  completedAttempts: number;
  attempts7d: number;
  publishedNotices: number;
  questionsByStatus: Record<string, number>;
  openReports: number;
  pendingReview: number;
  openSupportRequests: number;
}

interface AdminNotice {
  id: string;
  title: string;
  body: string;
  category: string;
  status: string;
  pinned: boolean;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentMime: string | null;
  publishedAt: string | null;
  createdAt: string;
  author: string | null;
}

interface QueueQuestion {
  id: string;
  publicId: string;
  stem: string;
  status: string;
  difficulty: string;
  topicName: string;
  author: string;
  openReports: number;
  updatedAt: string;
}

interface Report {
  id: string;
  reason: string;
  details: string;
  status: string;
  question: { id: string; publicId: string; stem: string };
  reporter: string;
}

interface QuestionAsset {
  id: string;
  mimeType: string;
  altText: string;
  url: string | null;
  createdAt: string;
}

interface QuestionDetail {
  id: string;
  publicId: string;
  stem: string;
  status: string;
  assets: QuestionAsset[];
}

interface FeatureFlag {
  key: string;
  description: string | null;
  enabled: boolean;
  rolloutPercentage: number;
  updatedAt: string;
}

interface AuditLog {
  id: string;
  action: string;
  actor: string;
  targetType: string;
  targetId: string | null;
  createdAt: string;
  requestId: string | null;
}

interface AdminUser {
  id: string;
  email: string;
  displayName: string | null;
  status: string;
  roles: string[];
  onboarded: boolean;
  attempts: number;
  authoredQuestions: number;
  createdAt: string;
  lastLoginAt: string | null;
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

const LEARNER_URL = process.env.NEXT_PUBLIC_LEARNER_URL ?? "http://localhost:3000";
const ADMIN_ROLES = new Set(["REVIEWER", "SUPPORT", "ADMIN", "SUPER_ADMIN"]);

function hasAdminRole(roles: string[]): boolean {
  return roles.some((role) => ADMIN_ROLES.has(role));
}

export default function AdminPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [checking, setChecking] = useState(true);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [inReview, setInReview] = useState<QueueQuestion[]>([]);
  const [approved, setApproved] = useState<QueueQuestion[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [devEmail, setDevEmail] = useState("admin@prashnex.dev");
  const [assetQuestion, setAssetQuestion] = useState<QuestionDetail | null>(null);
  const [assetFile, setAssetFile] = useState<File | null>(null);
  const [assetAlt, setAssetAlt] = useState("");
  const [assetBusy, setAssetBusy] = useState(false);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [opsBusy, setOpsBusy] = useState<string | null>(null);
  const [opsLoaded, setOpsLoaded] = useState(false);
  const [notices, setNotices] = useState<AdminNotice[]>([]);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [noticeCategory, setNoticeCategory] = useState("UPDATE");
  const [noticeStatus, setNoticeStatus] = useState("PUBLISHED");
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeFile, setNoticeFile] = useState<File | null>(null);
  const [noticeBusy, setNoticeBusy] = useState(false);
  const [noticeError, setNoticeError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [overviewData, reviewData, approvedData, reportData] = await Promise.all([
        adminFetch<Overview>("/admin/overview"),
        adminFetch<{ questions: QueueQuestion[] }>("/questions?status=IN_REVIEW&limit=25"),
        adminFetch<{ questions: QueueQuestion[] }>("/questions?status=APPROVED&limit=25"),
        adminFetch<{ reports: Report[] }>("/questions/reports"),
      ]);
      setOverview(overviewData);
      setInReview(reviewData.questions);
      setApproved(approvedData.questions);
      setReports(reportData.reports);
    } catch (caught) {
      if (caught instanceof AdminApiError && caught.status === 401) {
        setMe(null);
        return;
      }
      setError(caught instanceof AdminApiError ? caught.message : "Could not load admin data.");
    }
  }, []);

  const loadOps = useCallback(async (roles: string[]) => {
    const canFlags = roles.some((role) => role === "ADMIN" || role === "SUPER_ADMIN");
    const canAudit = canFlags;
    const canUsers = roles.some(
      (role) => role === "SUPPORT" || role === "ADMIN" || role === "SUPER_ADMIN",
    );
    const canNotices = roles.some((role) => role === "ADMIN" || role === "SUPER_ADMIN");
    const results = await Promise.allSettled([
      canFlags ? adminFetch<{ flags: FeatureFlag[] }>("/admin/flags") : Promise.resolve(null),
      canAudit ? adminFetch<{ logs: AuditLog[] }>("/admin/audit?limit=25") : Promise.resolve(null),
      canUsers
        ? adminFetch<{ users: AdminUser[] }>("/admin/users?limit=10")
        : Promise.resolve(null),
      canNotices
        ? adminFetch<{ notices: AdminNotice[] }>("/admin/notices")
        : Promise.resolve(null),
    ]);
    const [flagResult, auditResult, userResult, noticeResult] = results;
    if (flagResult.status === "fulfilled" && flagResult.value) setFlags(flagResult.value.flags);
    if (auditResult.status === "fulfilled" && auditResult.value)
      setAuditLogs(auditResult.value.logs);
    if (userResult.status === "fulfilled" && userResult.value)
      setAdminUsers(userResult.value.users);
    if (noticeResult.status === "fulfilled" && noticeResult.value)
      setNotices(noticeResult.value.notices);
    setOpsLoaded(true);
  }, []);

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const meData = await adminFetch<Me>("/auth/me");
        if (!active) return;
        if (!hasAdminRole(meData.roles)) {
          setError("This Google account does not have an administrator role.");
          setMe(null);
          return;
        }
        setMe(meData);
        await Promise.all([loadData(), loadOps(meData.roles)]);
      } catch {
        if (active) setMe(null);
      } finally {
        if (active) setChecking(false);
      }
    }
    void check();
    return () => {
      active = false;
    };
  }, [loadData, loadOps]);

  async function devSignIn(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await adminFetch("/auth/dev/sign-in", {
        method: "POST",
        body: JSON.stringify({ email: devEmail }),
      });
      const meData = await adminFetch<Me>("/auth/me");
      if (!hasAdminRole(meData.roles)) {
        setError("This account does not have an administrator role.");
        return;
      }
      setMe(meData);
      await Promise.all([loadData(), loadOps(meData.roles)]);
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.message : "Sign-in failed.");
    }
  }

  async function transition(
    question: QueueQuestion,
    action: "approve" | "publish" | "request_revision",
  ) {
    let notes: string | undefined;
    if (action === "request_revision") {
      const entered = window.prompt("What needs to change? (required)");
      if (!entered) return;
      notes = entered;
    }
    setBusy(question.id);
    setError(null);
    setNotice(null);
    try {
      await adminFetch(`/questions/${question.id}/transitions`, {
        method: "POST",
        body: JSON.stringify({ action, notes }),
      });
      setNotice(`${question.publicId}: ${action.replace("_", " ")} complete.`);
      await loadData();
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  async function resolveReport(report: Report, status: "RESOLVED" | "DISMISSED") {
    setBusy(report.id);
    setError(null);
    try {
      await adminFetch(`/questions/reports/${report.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, notes: "Reviewed in the admin portal." }),
      });
      setNotice(`Report ${report.id.slice(0, 8)} ${status.toLowerCase()}.`);
      await loadData();
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  async function openAssets(question: QueueQuestion) {
    setAssetError(null);
    setAssetFile(null);
    setAssetAlt("");
    try {
      const detail = await adminFetch<QuestionDetail>(`/questions/${question.id}`);
      setAssetQuestion(detail);
    } catch (caught) {
      setError(
        caught instanceof AdminApiError ? caught.message : "Could not load question images.",
      );
    }
  }

  async function refreshAssets(questionId: string) {
    const detail = await adminFetch<QuestionDetail>(`/questions/${questionId}`);
    setAssetQuestion(detail);
  }

  async function uploadAsset(event: React.FormEvent) {
    event.preventDefault();
    if (!assetQuestion || !assetFile) return;
    if (assetAlt.trim().length < 3) {
      setAssetError("Add a short description of the image for screen readers.");
      return;
    }
    const form = new FormData();
    form.append("file", assetFile);
    form.append("altText", assetAlt.trim());
    setAssetBusy(true);
    setAssetError(null);
    try {
      await adminFetch(`/questions/${assetQuestion.id}/assets`, {
        method: "POST",
        body: form,
      });
      await refreshAssets(assetQuestion.id);
      setAssetFile(null);
      setAssetAlt("");
    } catch (caught) {
      setAssetError(caught instanceof AdminApiError ? caught.message : "Upload failed.");
    } finally {
      setAssetBusy(false);
    }
  }

  async function deleteAsset(assetId: string) {
    if (!assetQuestion) return;
    if (!window.confirm("Remove this image from the question?")) return;
    setAssetBusy(true);
    setAssetError(null);
    try {
      await adminFetch(`/questions/${assetQuestion.id}/assets/${assetId}`, { method: "DELETE" });
      await refreshAssets(assetQuestion.id);
    } catch (caught) {
      setAssetError(caught instanceof AdminApiError ? caught.message : "Could not remove image.");
    } finally {
      setAssetBusy(false);
    }
  }

  async function toggleFlag(flag: FeatureFlag) {
    setOpsBusy(`flag:${flag.key}`);
    setError(null);
    try {
      const updated = await adminFetch<{ key: string; enabled: boolean }>(
        `/admin/flags/${flag.key}`,
        { method: "PATCH", body: JSON.stringify({ enabled: !flag.enabled }) },
      );
      setFlags((current) =>
        current.map((entry) =>
          entry.key === updated.key ? { ...entry, enabled: updated.enabled } : entry,
        ),
      );
      setNotice(`${flag.key}: ${updated.enabled ? "enabled" : "disabled"}.`);
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.message : "Could not update the flag.");
    } finally {
      setOpsBusy(null);
    }
  }

  async function searchUsers(event: React.FormEvent) {
    event.preventDefault();
    setOpsBusy("users");
    setError(null);
    try {
      const query = userSearch.trim();
      const data = await adminFetch<{ users: AdminUser[] }>(
        `/admin/users?limit=20${query ? `&search=${encodeURIComponent(query)}` : ""}`,
      );
      setAdminUsers(data.users);
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.message : "Could not load users.");
    } finally {
      setOpsBusy(null);
    }
  }

  async function refreshNotices() {
    const data = await adminFetch<{ notices: AdminNotice[] }>("/admin/notices");
    setNotices(data.notices);
  }

  async function createNotice(event: React.FormEvent) {
    event.preventDefault();
    setNoticeError(null);
    setNoticeBusy(true);
    try {
      const form = new FormData();
      form.append("title", noticeTitle.trim());
      form.append("body", noticeBody.trim());
      form.append("category", noticeCategory);
      form.append("status", noticeStatus);
      form.append("pinned", noticePinned ? "true" : "false");
      if (noticeFile) form.append("file", noticeFile);
      await adminFetch<AdminNotice>("/admin/notices", { method: "POST", body: form });
      setNoticeTitle("");
      setNoticeBody("");
      setNoticeCategory("UPDATE");
      setNoticeStatus("PUBLISHED");
      setNoticePinned(false);
      setNoticeFile(null);
      setNotice("Notice saved.");
      await refreshNotices();
      await loadData();
    } catch (caught) {
      setNoticeError(caught instanceof AdminApiError ? caught.message : "Could not save notice.");
    } finally {
      setNoticeBusy(false);
    }
  }

  async function updateNotice(notice: AdminNotice, patch: { status?: string; pinned?: boolean }) {
    setOpsBusy(`notice:${notice.id}`);
    setError(null);
    try {
      await adminFetch<AdminNotice>(`/admin/notices/${notice.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      await refreshNotices();
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.message : "Could not update notice.");
    } finally {
      setOpsBusy(null);
    }
  }

  async function removeNotice(notice: AdminNotice) {
    if (!window.confirm(`Delete notice "${notice.title}"?`)) return;
    setOpsBusy(`notice:${notice.id}`);
    setError(null);
    try {
      await adminFetch(`/admin/notices/${notice.id}`, { method: "DELETE" });
      setNotice("Notice deleted.");
      await refreshNotices();
      await loadData();
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.message : "Could not delete notice.");
    } finally {
      setOpsBusy(null);
    }
  }

  async function setUserStatus(user: AdminUser, status: "ACTIVE" | "DISABLED") {
    if (status === "DISABLED" && !window.confirm(`Block ${user.displayName ?? "this user"}?`)) {
      return;
    }
    setOpsBusy(`user:${user.id}`);
    setError(null);
    try {
      const updated = await adminFetch<{ id: string; status: string }>(
        `/admin/users/${user.id}/status`,
        { method: "PATCH", body: JSON.stringify({ status }) },
      );
      setAdminUsers((current) =>
        current.map((entry) =>
          entry.id === updated.id ? { ...entry, status: updated.status } : entry,
        ),
      );
      setNotice(`${user.displayName ?? "User"}: ${status === "DISABLED" ? "blocked" : "unblocked"}.`);
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.message : "Could not update user.");
    } finally {
      setOpsBusy(null);
    }
  }

  async function logout() {
    try {
      await adminFetch("/auth/logout", { method: "POST", body: JSON.stringify({}) });
    } finally {
      setMe(null);
    }
  }

  function googleSignIn() {
    const returnTo = encodeURIComponent(window.location.origin);
    window.location.assign(`/api/v1/auth/google/start?returnTo=${returnTo}`);
  }

  if (checking) {
    return <div className="shell">Loading admin…</div>;
  }

  if (!me) {
    return (
      <div className="shell">
        <div className="card login">
          <h1>Prashnex Admin</h1>
          <p className="muted">
            Content review and operations. Sign in with the Google account that has an administrator
            role.
          </p>
          {error ? <div className="alert">{error}</div> : null}
          <div style={{ marginTop: "1rem" }}>
            <button className="btn btn-primary" type="button" onClick={googleSignIn}>
              Continue with Google
            </button>
          </div>
          {process.env.NODE_ENV !== "production" ? (
            <>
              <p className="muted" style={{ marginTop: "1.2rem" }}>
                Local development shortcut:
              </p>
              <form onSubmit={devSignIn}>
                <div className="field">
                  <label htmlFor="admin-email">Admin email</label>
                  <input
                    id="admin-email"
                    className="input"
                    type="email"
                    value={devEmail}
                    onChange={(event) => setDevEmail(event.target.value)}
                    required
                  />
                </div>
                <div style={{ marginTop: "0.9rem" }}>
                  <button className="btn" type="submit">
                    Development sign-in
                  </button>
                </div>
              </form>
              <p className="muted" style={{ marginTop: "0.8rem" }}>
                Seeded accounts: admin@prashnex.dev, reviewer@prashnex.dev,
                contributor@prashnex.dev.
              </p>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  const canManageFlags = me.roles.some((role) => role === "ADMIN" || role === "SUPER_ADMIN");
  const canManageUsers = canManageFlags;
  const canReadUsers = me.roles.some(
    (role) => role === "SUPPORT" || role === "ADMIN" || role === "SUPER_ADMIN",
  );
  const canImport = me.roles.some((role) =>
    ["CONTRIBUTOR", "REVIEWER", "ADMIN", "SUPER_ADMIN"].includes(role),
  );

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">
              <rect width="64" height="64" rx="16" fill="#20372d" />
              <path
                d="M19 55 C24 46 26 36 30 25 C32 18 36 13 43 12.5 C51 12 56.5 18 53.5 26 C50.5 34 40 37.5 30 34"
                fill="none"
                stroke="#f8f5ec"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M20 54.5 C27 57 35 54.5 43 49"
                fill="none"
                stroke="#f8f5ec"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
              <circle cx="48.5" cy="12.5" r="2.6" fill="#d8ab83" />
            </svg>
            <span>Prashnex Admin</span>
            <span className="badge">{me.roles.join(" · ")}</span>
          </div>
          <div className="stack">
            <span className="muted">{me.email}</span>
            <a className="btn" href={LEARNER_URL} target="_blank" rel="noreferrer">
              Learner site
            </a>
            <button className="btn" type="button" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="shell">
        <h1 style={{ marginBottom: "0.2rem" }}>Content operations</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          Review queue, publication, and reported issues. Every transition is audited.
        </p>

        {error ? <div className="alert">{error}</div> : null}
        {notice ? <div className="alert success">{notice}</div> : null}

        {overview ? (
          <section className="grid stats" aria-label="Platform overview">
            <div className="card">
              <p className="muted">Active users</p>
              <p className="stat-value">{overview.users}</p>
              <p className="muted">{overview.activeUsers24h} active in 24h</p>
            </div>
            <div className="card">
              <p className="muted">Completed attempts</p>
              <p className="stat-value">{overview.completedAttempts}</p>
            </div>
            <div className="card">
              <p className="muted">Awaiting review</p>
              <p className="stat-value">{overview.pendingReview}</p>
            </div>
            <div className="card">
              <p className="muted">Open reports</p>
              <p className="stat-value">{overview.openReports}</p>
            </div>
            <div className="card">
              <p className="muted">Open support</p>
              <p className="stat-value">{overview.openSupportRequests}</p>
            </div>
            <div className="card">
              <p className="muted">New users (7d)</p>
              <p className="stat-value">{overview.newUsers7d}</p>
            </div>
            <div className="card">
              <p className="muted">Attempts (7d)</p>
              <p className="stat-value">{overview.attempts7d}</p>
            </div>
            <div className="card">
              <p className="muted">Published notices</p>
              <p className="stat-value">{overview.publishedNotices}</p>
            </div>
            <div className="card">
              <p className="muted">Blocked users</p>
              <p className="stat-value">{overview.disabledUsers}</p>
            </div>
          </section>
        ) : null}

        <div className="split">
          <section className="card">
            <div className="stack" style={{ justifyContent: "space-between" }}>
              <h2>Review queue</h2>
              <span className="badge">{inReview.length} in review</span>
            </div>
            {inReview.length === 0 ? (
              <p className="muted">Nothing is waiting for review.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Question</th>
                    <th>Topic</th>
                    <th>Author</th>
                    <th>Reports</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {inReview.map((question) => (
                    <tr key={question.id}>
                      <td>
                        <strong>{question.publicId}</strong>
                        <div className="muted">{question.stem}</div>
                      </td>
                      <td>{question.topicName}</td>
                      <td>{question.author}</td>
                      <td>{question.openReports}</td>
                      <td>
                        <div className="stack">
                          <button
                            className="btn btn-primary"
                            type="button"
                            disabled={busy === question.id}
                            onClick={() => transition(question, "approve")}
                          >
                            Approve
                          </button>
                          <button
                            className="btn"
                            type="button"
                            disabled={busy === question.id}
                            onClick={() => transition(question, "request_revision")}
                          >
                            Request changes
                          </button>
                          <button
                            className="btn"
                            type="button"
                            disabled={busy === question.id}
                            onClick={() => void openAssets(question)}
                          >
                            Images
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <h2 style={{ marginTop: "1.5rem" }}>Approved, awaiting publication</h2>
            {approved.length === 0 ? (
              <p className="muted">No approved questions are waiting to publish.</p>
            ) : (
              <ul style={{ paddingLeft: "1.1rem" }}>
                {approved.map((question) => (
                  <li key={question.id} style={{ marginBottom: "0.6rem" }}>
                    <strong>{question.publicId}</strong> — {question.topicName}
                    <div className="stack" style={{ marginTop: "0.3rem" }}>
                      <button
                        className="btn btn-primary"
                        type="button"
                        disabled={busy === question.id}
                        onClick={() => transition(question, "publish")}
                      >
                        Publish
                      </button>
                      <button
                        className="btn"
                        type="button"
                        disabled={busy === question.id}
                        onClick={() => void openAssets(question)}
                      >
                        Images
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>Reported questions</h2>
            {reports.length === 0 ? (
              <p className="muted">No open reports.</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {reports.map((report) => (
                  <li
                    key={report.id}
                    style={{
                      borderTop: "1px solid var(--line)",
                      paddingTop: "0.8rem",
                      marginTop: "0.8rem",
                    }}
                  >
                    <div className="stack" style={{ justifyContent: "space-between" }}>
                      <strong>{report.question.publicId}</strong>
                      <span className="badge">{report.reason.replace(/_/g, " ")}</span>
                    </div>
                    <p className="muted" style={{ margin: "0.3rem 0" }}>
                      {report.details}
                    </p>
                    <p className="muted" style={{ margin: "0.2rem 0" }}>
                      Reported by {report.reporter}
                    </p>
                    <div className="stack" style={{ marginTop: "0.4rem" }}>
                      <button
                        className="btn"
                        type="button"
                        disabled={busy === report.id}
                        onClick={() => resolveReport(report, "RESOLVED")}
                      >
                        Resolve
                      </button>
                      <button
                        className="btn"
                        type="button"
                        disabled={busy === report.id}
                        onClick={() => resolveReport(report, "DISMISSED")}
                      >
                        Dismiss
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {opsLoaded && canManageFlags ? (
          <section className="card" style={{ marginTop: "1rem" }}>
            <div className="stack" style={{ justifyContent: "space-between" }}>
              <h2>Feature flags</h2>
              <span className="badge">{flags.filter((flag) => flag.enabled).length} enabled</span>
            </div>
            <p className="muted">
              Toggles apply to new sessions immediately. Every change is written to the audit log.
            </p>
            {flags.length === 0 ? (
              <p className="muted">No feature flags are configured.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Flag</th>
                    <th>Description</th>
                    <th>Rollout</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {flags.map((flag) => (
                    <tr key={flag.key}>
                      <td>
                        <strong>{flag.key}</strong>
                      </td>
                      <td className="muted">{flag.description ?? "—"}</td>
                      <td>{flag.rolloutPercentage}%</td>
                      <td>
                        <span className={`badge ${flag.enabled ? "success" : ""}`}>
                          {flag.enabled ? "Enabled" : "Disabled"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn"
                          type="button"
                          disabled={opsBusy === `flag:${flag.key}`}
                          onClick={() => void toggleFlag(flag)}
                        >
                          {flag.enabled ? "Disable" : "Enable"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ) : null}

        {opsLoaded && canManageFlags ? (
          <section className="card" style={{ marginTop: "1rem" }}>
            <div className="stack" style={{ justifyContent: "space-between" }}>
              <h2>Notices and updates</h2>
              <span className="badge">{notices.length} notices</span>
            </div>
            <p className="muted">
              Publish announcements, blogs and website updates. Attachments are optional: PNG, JPEG,
              WebP, GIF, PDF, Word, Excel, PowerPoint or TXT (4 MB maximum).
            </p>
            {noticeError ? <div className="alert">{noticeError}</div> : null}
            <form onSubmit={createNotice} style={{ marginBottom: "1.5rem" }}>
              <div className="field">
                <label htmlFor="notice-title">Title</label>
                <input
                  id="notice-title"
                  className="input"
                  value={noticeTitle}
                  onChange={(event) => setNoticeTitle(event.target.value)}
                  minLength={2}
                  maxLength={200}
                  required
                  disabled={noticeBusy}
                />
              </div>
              <div className="field">
                <label htmlFor="notice-body">Message</label>
                <textarea
                  id="notice-body"
                  className="input"
                  rows={4}
                  value={noticeBody}
                  onChange={(event) => setNoticeBody(event.target.value)}
                  minLength={2}
                  maxLength={20000}
                  required
                  disabled={noticeBusy}
                />
              </div>
              <div className="stack" style={{ alignItems: "flex-end" }}>
                <div className="field">
                  <label htmlFor="notice-category">Category</label>
                  <select
                    id="notice-category"
                    className="input"
                    value={noticeCategory}
                    onChange={(event) => setNoticeCategory(event.target.value)}
                    disabled={noticeBusy}
                  >
                    <option value="UPDATE">Update</option>
                    <option value="BLOG">Blog</option>
                    <option value="ANNOUNCEMENT">Announcement</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="notice-status">Status</label>
                  <select
                    id="notice-status"
                    className="input"
                    value={noticeStatus}
                    onChange={(event) => setNoticeStatus(event.target.value)}
                    disabled={noticeBusy}
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>
                <label className="stack" style={{ gap: "0.4rem" }}>
                  <input
                    type="checkbox"
                    checked={noticePinned}
                    onChange={(event) => setNoticePinned(event.target.checked)}
                    disabled={noticeBusy}
                  />
                  Pin to top
                </label>
              </div>
              <div className="field">
                <label htmlFor="notice-file">Attachment (optional)</label>
                <input
                  id="notice-file"
                  className="input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
                  onChange={(event) => setNoticeFile(event.target.files?.[0] ?? null)}
                  disabled={noticeBusy}
                />
              </div>
              <button className="btn btn-primary" type="submit" disabled={noticeBusy}>
                {noticeBusy ? "Publishing…" : "Publish notice"}
              </button>
            </form>

            {notices.length === 0 ? (
              <p className="muted">No notices yet.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Notice</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Pinned</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {notices.map((notice) => (
                    <tr key={notice.id}>
                      <td>
                        <strong>{notice.title}</strong>
                        <div className="muted">
                          {formatDate(notice.publishedAt ?? notice.createdAt)}
                          {notice.attachmentUrl ? (
                            <>
                              {" · "}
                              <a href={notice.attachmentUrl} target="_blank" rel="noreferrer">
                                {notice.attachmentName ?? "Attachment"}
                              </a>
                            </>
                          ) : null}
                        </div>
                      </td>
                      <td>{notice.category}</td>
                      <td>
                        <span className={`badge ${notice.status === "PUBLISHED" ? "success" : ""}`}>
                          {notice.status}</span>
                      </td>
                      <td>{notice.pinned ? "Yes" : "No"}</td>
                      <td>
                        <div className="stack">
                          <button
                            className="btn"
                            type="button"
                            disabled={opsBusy === `notice:${notice.id}`}
                            onClick={() =>
                              void updateNotice(notice, {
                                status: notice.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
                              })
                            }
                          >
                            {notice.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                          </button>
                          <button
                            className="btn"
                            type="button"
                            disabled={opsBusy === `notice:${notice.id}`}
                            onClick={() => void updateNotice(notice, { pinned: !notice.pinned })}
                          >
                            {notice.pinned ? "Unpin" : "Pin"}
                          </button>
                          <button
                            className="btn"
                            type="button"
                            disabled={opsBusy === `notice:${notice.id}`}
                            onClick={() => void removeNotice(notice)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ) : null}

        {canImport ? <ImportWizard /> : null}

        {opsLoaded && canManageFlags ? (
          <section className="card" style={{ marginTop: "1rem" }}>
            <div className="stack" style={{ justifyContent: "space-between" }}>
              <h2>Recent audit log</h2>
              <span className="badge">{auditLogs.length} entries</span>
            </div>
            <p className="muted">
              Privileged actions with actor, target, and request ID. Newest first.
            </p>
            {auditLogs.length === 0 ? (
              <p className="muted">No audit entries yet.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Target</th>
                    <th>Request</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="muted">{formatDate(log.createdAt)}</td>
                      <td>
                        <strong>{log.action}</strong>
                      </td>
                      <td>{log.actor}</td>
                      <td className="muted">
                        {log.targetType}
                        {log.targetId ? ` · ${log.targetId.slice(0, 12)}` : ""}
                      </td>
                      <td className="muted">{log.requestId?.slice(0, 8) ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ) : null}

        {opsLoaded && canReadUsers ? (
          <section className="card" style={{ marginTop: "1rem" }}>
            <div className="stack" style={{ justifyContent: "space-between" }}>
              <h2>Users</h2>
              <span className="badge">{adminUsers.length} shown</span>
            </div>
            <p className="muted">
              Emails are masked. Search by email or display name to find an account.
            </p>
            <form onSubmit={searchUsers} className="stack" style={{ marginBottom: "1rem" }}>
              <input
                className="input"
                type="search"
                aria-label="Search users"
                placeholder="Search users"
                value={userSearch}
                onChange={(event) => setUserSearch(event.target.value)}
                maxLength={120}
              />
              <button className="btn" type="submit" disabled={opsBusy === "users"}>
                {opsBusy === "users" ? "Searching…" : "Search"}
              </button>
            </form>
            {adminUsers.length === 0 ? (
              <p className="muted">No matching users.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Roles</th>
                    <th>Status</th>
                    <th>Attempts</th>
                    <th>Last sign-in</th>
                    {canManageUsers ? <th>Actions</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {adminUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <strong>{user.displayName ?? "Unnamed"}</strong>
                        <div className="muted">{user.email}</div>
                      </td>
                      <td>
                        <span className="stack">
                          {user.roles.map((role) => (
                            <span key={role} className="badge">
                              {role.replace(/_/g, " ")}
                            </span>
                          ))}
                        </span>
                      </td>
                      <td>
                        {user.status}
                        {!user.onboarded ? <div className="muted">Not onboarded</div> : null}
                      </td>
                      <td>
                        {user.attempts}
                        <div className="muted">{user.authoredQuestions} authored</div>
                      </td>
                      <td className="muted">{formatDate(user.lastLoginAt)}</td>
                      {canManageUsers ? (
                        <td>
                          {user.id === me.id ? (
                            <span className="muted">You</span>
                          ) : user.status === "DISABLED" ? (
                            <button
                              className="btn"
                              type="button"
                              disabled={opsBusy === `user:${user.id}`}
                              onClick={() => void setUserStatus(user, "ACTIVE")}
                            >
                              Unblock
                            </button>
                          ) : user.status === "ACTIVE" ? (
                            <button
                              className="btn"
                              type="button"
                              disabled={opsBusy === `user:${user.id}`}
                              onClick={() => void setUserStatus(user, "DISABLED")}
                            >
                              Block
                            </button>
                          ) : (
                            <span className="muted">{user.status}</span>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ) : null}

        <p className="muted" style={{ marginTop: "1.5rem" }}>
          Role enforcement is server-side. Approving your own authored question is blocked by the
          API.
        </p>
      </main>

      {assetQuestion ? (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !assetBusy) setAssetQuestion(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="assets-title"
            className="card modal"
          >
            <div className="stack" style={{ justifyContent: "space-between" }}>
              <h2 id="assets-title">Images · {assetQuestion.publicId}</h2>
              <button
                className="btn"
                type="button"
                onClick={() => setAssetQuestion(null)}
                disabled={assetBusy}
              >
                Close
              </button>
            </div>
            <p className="muted" style={{ marginTop: "0.3rem" }}>
              {assetQuestion.stem.slice(0, 200)}
            </p>

            <p className="muted">
              Private Supabase Storage objects, served through one-hour signed URLs. PNG, JPEG or
              WebP; 4 MB maximum; up to 10 per question.
            </p>

            {assetError ? <div className="alert">{assetError}</div> : null}

            {assetQuestion.assets.length === 0 ? (
              <p className="muted">No images attached yet.</p>
            ) : (
              <ul className="asset-list">
                {assetQuestion.assets.map((asset) => (
                  <li key={asset.id}>
                    {asset.url ? (
                      <img
                        src={asset.url}
                        alt={asset.altText}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="asset-thumb"
                      />
                    ) : (
                      <div className="asset-thumb asset-missing">Unavailable</div>
                    )}
                    <div className="asset-meta">
                      <span>{asset.altText}</span>
                      <span className="muted">{asset.mimeType}</span>
                    </div>
                    <button
                      className="btn"
                      type="button"
                      disabled={assetBusy}
                      onClick={() => void deleteAsset(asset.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={uploadAsset} className="asset-form">
              <div className="field">
                <label htmlFor="asset-file">Image file</label>
                <input
                  id="asset-file"
                  className="input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => setAssetFile(event.target.files?.[0] ?? null)}
                  disabled={assetBusy}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="asset-alt">Alt text</label>
                <input
                  id="asset-alt"
                  className="input"
                  value={assetAlt}
                  onChange={(event) => setAssetAlt(event.target.value)}
                  placeholder="Describe the diagram for screen readers"
                  minLength={3}
                  maxLength={300}
                  disabled={assetBusy}
                  required
                />
              </div>
              <button className="btn btn-primary" type="submit" disabled={assetBusy || !assetFile}>
                {assetBusy ? "Working…" : "Upload image"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}

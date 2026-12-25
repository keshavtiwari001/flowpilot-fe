"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

const FREQUENCY_LABELS = {
  daily: "Daily",
  hourly: "Hourly",
  "15m": "Every 15 min",
};

const RUN_STATUS_STYLES = {
  queued: "border-slate-300 bg-slate-100 text-slate-700",
  running: "border-blue-200 bg-blue-50 text-blue-700",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  failed: "border-red-200 bg-red-50 text-red-700",
};

const SEVERITY_STYLES = {
  high: "border-red-200 bg-red-50 text-red-700",
  medium: "border-amber-200 bg-amber-50 text-amber-800",
  low: "border-slate-200 bg-slate-100 text-slate-700",
};

const CATEGORY_LABELS = {
  seo: "SEO (35%)",
  performance: "Performance (25%)",
  accessibility: "Accessibility (20%)",
  technical: "Technical (20%)",
};

function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-IN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function scoreColor(score) {
  if (score >= 85) return "text-emerald-700";
  if (score >= 60) return "text-amber-700";
  return "text-red-700";
}

export default function WebsiteDetailClient({ website, initialRuns, planLimits }) {
  const [runsData, setRunsData] = useState(initialRuns);
  const [selectedRunId, setSelectedRunId] = useState(initialRuns.items[0]?.id || null);
  const [error, setError] = useState("");
  const [loadingPage, setLoadingPage] = useState(false);

  const hasActiveRun =
    (runsData.items.length === 0 && website.status === "active") ||
    runsData.items.some(
      (run) =>
        run.status === "queued" ||
        run.status === "running" ||
        (run.status === "completed" && planLimits.aiEnabled && run.aiStatus === "pending")
    );

  // Poll every 5s while any run on the current page is queued or running
  useEffect(() => {
    if (!hasActiveRun) return undefined;

    const timer = setInterval(async () => {
      try {
        const fresh = await apiFetch(
          `/api/websites/${website.id}/runs?page=${runsData.page}&limit=${runsData.limit}`
        );
        setRunsData(fresh);
        setSelectedRunId((prev) => prev || fresh.items[0]?.id || null);
        setError("");
      } catch (err) {
        setError(err.message || "Could not refresh audit status.");
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [hasActiveRun, website.id, runsData.page, runsData.limit]);

  async function loadPage(nextPage) {
    setError("");
    setLoadingPage(true);
    try {
      const fresh = await apiFetch(
        `/api/websites/${website.id}/runs?page=${nextPage}&limit=${runsData.limit}`
      );
      setRunsData(fresh);
      setSelectedRunId(fresh.items[0]?.id || null);
    } catch (err) {
      setError(err.message || "Could not load run history.");
    } finally {
      setLoadingPage(false);
    }
  }

  const selectedRun =
    runsData.items.find((r) => r.id === selectedRunId) || runsData.items[0] || null;
  const report = selectedRun?.report || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/websites"
          className="text-sm font-medium text-slate-600 hover:text-slate-900 hover:underline"
        >
          ← Back to websites
        </Link>
        {hasActiveRun ? (
          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            Audit in progress · refreshing every 5s
          </span>
        ) : null}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h1 className="break-all text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {website.url}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span
            className={`rounded-full border px-2.5 py-0.5 font-medium ${
              website.status === "active"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : website.pausedReason === "plan_limit"
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-slate-300 bg-slate-100 text-slate-700"
            }`}
          >
            {website.status === "active"
              ? "Active"
              : website.pausedReason === "plan_limit"
                ? "Paused (plan limit)"
                : "Paused"}
          </span>
          <span>Schedule: {FREQUENCY_LABELS[website.frequency] || website.frequency}</span>
          <span>Next run: {formatDateTime(website.nextRunAt)}</span>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {runsData.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-800">No audit runs yet</p>
          <p className="mt-1 text-xs text-slate-500">
            FlowPilot dispatches scheduled audits automatically every minute. Your
            first report will appear here shortly.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {selectedRun ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-900">
                    Audit Report
                  </h2>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase ${RUN_STATUS_STYLES[selectedRun.status] || RUN_STATUS_STYLES.queued}`}
                  >
                    {selectedRun.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Scheduled: {formatDateTime(selectedRun.scheduledFor)} · Attempts:{" "}
                  {selectedRun.attempts}
                  {selectedRun.completedAt
                    ? ` · Completed: ${formatDateTime(selectedRun.completedAt)}`
                    : ""}
                </p>

                {selectedRun.status === "failed" ? (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    <strong>Audit failed:</strong>{" "}
                    {selectedRun.failReason || "Unknown error"}
                  </div>
                ) : null}

                {selectedRun.status === "queued" || selectedRun.status === "running" ? (
                  <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                    This audit is currently {selectedRun.status}. This page updates
                    automatically every 5 seconds.
                    {selectedRun.failReason ? (
                      <p className="mt-1 text-xs">
                        Last temporary issue: {selectedRun.failReason}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {report ? (
                  <div className="mt-5 space-y-5">
                    <div className="grid gap-3 sm:grid-cols-5">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 sm:col-span-1">
                        <p className="text-xs font-medium text-slate-500">Overall</p>
                        <p className={`mt-1 text-3xl font-bold ${scoreColor(report.overallScore)}`}>
                          {report.overallScore}
                        </p>
                        <p className="text-xs text-slate-500">out of 100</p>
                      </div>
                      {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
                        const score = report.categoryScores?.[key] ?? 0;
                        return (
                          <div
                            key={key}
                            className="rounded-lg border border-slate-200 bg-white p-4"
                          >
                            <p className="text-xs font-medium text-slate-500">{label}</p>
                            <p className={`mt-1 text-2xl font-bold ${scoreColor(score)}`}>
                              {score}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {report.summary ? (
                      <div className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 sm:grid-cols-3">
                        <span>Pages crawled: {report.summary.pagesCrawled}</span>
                        <span>
                          Links sampled: {report.summary.linksSampled} (
                          {report.summary.brokenLinksCount} broken)
                        </span>
                        <span>Response: {report.summary.responseTimeMs} ms</span>
                        <span>
                          HTML size: {Math.round((report.summary.htmlSizeBytes || 0) / 1024)} KB
                        </span>
                        <span>HTTPS: {report.summary.https ? "Yes" : "No"}</span>
                        <span>
                          robots.txt: {report.summary.robotsFound ? "Found" : "Missing"} ·
                          sitemap: {report.summary.sitemapFound ? "Found" : "Missing"}
                        </span>
                      </div>
                    ) : null}

                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Issues ({report.issues?.length || 0})
                      </h3>
                      {!report.issues || report.issues.length === 0 ? (
                        <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                          No issues found in this audit.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {report.issues.map((issue) => (
                            <li
                              key={issue.code}
                              className="rounded-lg border border-slate-200 p-3 text-sm"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-xs font-semibold uppercase ${SEVERITY_STYLES[issue.severity] || SEVERITY_STYLES.low}`}
                                >
                                  {issue.severity}
                                </span>
                                <span className="text-xs font-medium uppercase text-slate-500">
                                  {issue.category}
                                </span>
                              </div>
                              <p className="mt-1.5 text-slate-900">{issue.message}</p>
                              {issue.evidence ? (
                                <p className="mt-1 break-all text-xs text-slate-500">
                                  {issue.evidence}
                                </p>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold text-slate-900">AI Suggestions</h3>
                        <span className="text-xs font-medium uppercase text-slate-500">
                          {selectedRun.aiStatus}
                        </span>
                      </div>

                      {!planLimits.aiEnabled || selectedRun.aiStatus === "skipped" ? (
                        <p className="mt-1.5 text-xs text-slate-600">
                          AI suggestions are available on Pro and Business plans.{" "}
                          <Link href="/billing" className="font-semibold underline">
                            Upgrade plan
                          </Link>
                        </p>
                      ) : selectedRun.aiStatus === "pending" ? (
                        <p className="mt-1.5 text-xs text-blue-700">
                          Generating practical SEO, speed, accessibility, and content
                          suggestions... This report stays available while AI runs.
                        </p>
                      ) : selectedRun.aiStatus === "failed" ? (
                        <p className="mt-1.5 text-xs text-amber-800">
                          AI suggestions could not be generated for this run. Your audit
                          report above is saved and unaffected.
                        </p>
                      ) : selectedRun.suggestions && selectedRun.suggestions.length > 0 ? (
                        <ul className="mt-3 space-y-2.5">
                          {selectedRun.suggestions.map((suggestion, idx) => (
                            <li
                              key={`${suggestion.category}-${idx}`}
                              className="rounded-lg border border-slate-200 bg-white p-3"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-xs font-semibold uppercase ${SEVERITY_STYLES[suggestion.priority] || SEVERITY_STYLES.low}`}
                                >
                                  {suggestion.priority}
                                </span>
                                <span className="text-xs font-medium uppercase text-slate-500">
                                  {suggestion.category}
                                </span>
                              </div>
                              <p className="mt-1.5 font-medium text-slate-900">
                                {suggestion.title}
                              </p>
                              <p className="mt-1 text-xs leading-5 text-slate-600">
                                {suggestion.action}
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1.5 text-xs text-slate-600">
                          No suggestions were returned for this run.
                        </p>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">Run History</h2>
            {loadingPage ? (
              <p className="mt-3 text-sm text-slate-500">Loading history...</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {runsData.items.map((run) => {
                  const isSelected = selectedRun?.id === run.id;
                  return (
                    <button
                      key={run.id}
                      type="button"
                      onClick={() => setSelectedRunId(run.id)}
                      className={`flex w-full flex-wrap items-center justify-between gap-2 px-3 py-3 text-left text-sm transition ${
                        isSelected ? "bg-slate-100" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-xs font-semibold uppercase ${RUN_STATUS_STYLES[run.status] || RUN_STATUS_STYLES.queued}`}
                          >
                            {run.status}
                          </span>
                          <span className="text-xs text-slate-600">
                            {formatDateTime(run.scheduledFor)}
                          </span>
                          <span className="text-xs text-slate-500">
                            Attempts: {run.attempts}
                          </span>
                        </div>
                        {run.failReason ? (
                          <p className="mt-1 truncate text-xs text-red-600">
                            {run.failReason}
                          </p>
                        ) : null}
                      </div>
                      <span className="text-sm font-bold text-slate-900">
                        {run.report?.overallScore !== undefined
                          ? `${run.report.overallScore}/100`
                          : "—"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {runsData.totalPages > 1 ? (
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span>
                  Page {runsData.page} of {runsData.totalPages} ({runsData.total} runs)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={runsData.page <= 1 || loadingPage}
                    onClick={() => loadPage(runsData.page - 1)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={runsData.page >= runsData.totalPages || loadingPage}
                    onClick={() => loadPage(runsData.page + 1)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

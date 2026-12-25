"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

const FREQUENCY_OPTIONS = [
  { key: "daily", label: "Daily" },
  { key: "hourly", label: "Hourly" },
  { key: "15m", label: "Every 15 minutes" },
];

const FREQUENCY_LABELS = {
  daily: "Daily",
  hourly: "Hourly",
  "15m": "Every 15 min",
};

function formatDate(value) {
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

export default function WebsitesClient({ initialData, planLimits }) {
  const [data, setData] = useState(initialData);
  const [url, setUrl] = useState("");
  const [frequency, setFrequency] = useState(planLimits.minFrequency || "daily");
  const [editingId, setEditingId] = useState(null);
  const [editUrl, setEditUrl] = useState("");
  const [editFrequency, setEditFrequency] = useState("daily");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadingPage, setLoadingPage] = useState(false);
  const [, startTransition] = useTransition();

  const [optimisticItems, applyOptimistic] = useOptimistic(
    data.items,
    (current, action) => {
      if (action.type === "add") {
        return [action.item, ...current];
      }
      if (action.type === "toggle") {
        return current.map((site) =>
          site.id === action.id
            ? {
                ...site,
                status: action.nextStatus,
                pausedReason: action.nextStatus === "paused" ? "user" : null,
              }
            : site
        );
      }
      return current;
    }
  );

  const activeCount = optimisticItems.filter((site) => site.status === "active").length;
  const atLimit =
    planLimits.maxWebsites !== null &&
    data.total >= planLimits.maxWebsites &&
    activeCount >= planLimits.maxWebsites;

  async function loadPage(nextPage) {
    setError("");
    setLoadingPage(true);
    try {
      const fresh = await apiFetch(`/api/websites?page=${nextPage}&limit=${data.limit}`);
      setData(fresh);
    } catch (err) {
      setError(err.message || "Could not load websites.");
    } finally {
      setLoadingPage(false);
    }
  }

  function handleCreate(event) {
    event.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;

    setError("");
    setNotice("");
    const tempItem = {
      id: `temp-${Date.now()}`,
      url: trimmedUrl,
      frequency,
      status: "active",
      pausedReason: null,
      nextRunAt: new Date().toISOString(),
      optimistic: true,
    };

    startTransition(async () => {
      applyOptimistic({ type: "add", item: tempItem });
      setBusyId("create");
      try {
        const result = await apiFetch("/api/websites", {
          method: "POST",
          body: JSON.stringify({ url: trimmedUrl, frequency }),
        });
        setData((prev) => ({
          ...prev,
          items: [result.website, ...prev.items],
          total: prev.total + 1,
        }));
        setUrl("");
        setNotice("Website added. First audit is queued automatically.");
      } catch (err) {
        setError(err.message || "Could not add website.");
      } finally {
        setBusyId("");
      }
    });
  }

  function handleToggleStatus(site) {
    const nextStatus = site.status === "active" ? "paused" : "active";
    setError("");
    setNotice("");

    startTransition(async () => {
      applyOptimistic({ type: "toggle", id: site.id, nextStatus });
      setBusyId(`toggle:${site.id}`);
      try {
        const result = await apiFetch(`/api/websites/${site.id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        });
        setData((prev) => ({
          ...prev,
          items: prev.items.map((item) =>
            item.id === site.id ? result.website : item
          ),
        }));
        setNotice(
          nextStatus === "paused"
            ? "Scheduled audits paused."
            : "Scheduled audits resumed."
        );
      } catch (err) {
        setError(err.message || "Could not update website status.");
      } finally {
        setBusyId("");
      }
    });
  }

  function startEdit(site) {
    setError("");
    setNotice("");
    setEditingId(site.id);
    setEditUrl(site.url);
    setEditFrequency(site.frequency);
  }

  async function handleSaveEdit(siteId) {
    setError("");
    setNotice("");
    setBusyId(`edit:${siteId}`);
    try {
      const result = await apiFetch(`/api/websites/${siteId}`, {
        method: "PATCH",
        body: JSON.stringify({ url: editUrl.trim(), frequency: editFrequency }),
      });
      setData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === siteId ? result.website : item
        ),
      }));
      setEditingId(null);
      setNotice("Website updated.");
    } catch (err) {
      setError(err.message || "Could not save changes.");
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(siteId) {
    setError("");
    setNotice("");
    setBusyId(`delete:${siteId}`);
    try {
      await apiFetch(`/api/websites/${siteId}`, { method: "DELETE" });
      setData((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item.id !== siteId),
        total: Math.max(0, prev.total - 1),
      }));
      setConfirmDeleteId(null);
      setNotice("Website deleted.");
    } catch (err) {
      setError(err.message || "Could not delete website.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Add a website</h2>
          <span className="text-xs text-slate-500">
            Plan: <strong className="text-slate-800">{planLimits.name}</strong> (
            {planLimits.maxWebsites === null
              ? "Unlimited active"
              : `${activeCount} / ${planLimits.maxWebsites} active`}
            )
          </span>
        </div>

        <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px_auto]">
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value)}
            aria-label="Audit frequency"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          >
            {FREQUENCY_OPTIONS.map((opt) => {
              const allowed = planLimits.allowedFrequencies.includes(opt.key);
              return (
                <option key={opt.key} value={opt.key} disabled={!allowed}>
                  {opt.label}
                  {!allowed ? " (Upgrade)" : ""}
                </option>
              );
            })}
          </select>
          <button
            type="submit"
            disabled={busyId === "create"}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {busyId === "create" ? "Verifying..." : "Add website"}
          </button>
        </form>

        {atLimit ? (
          <p className="mt-3 text-xs text-amber-800">
            You have reached your {planLimits.name} plan&apos;s active website limit.{" "}
            <Link href="/billing" className="font-semibold underline">
              Upgrade your plan
            </Link>{" "}
            to monitor more websites.
          </p>
        ) : null}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      {loadingPage ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading websites...
        </div>
      ) : optimisticItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-800">No websites yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Add a live, public website above to start scheduled audits.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {optimisticItems.map((site) => {
            const isEditing = editingId === site.id;
            const isDeleting = confirmDeleteId === site.id;
            const isBusy =
              site.optimistic ||
              busyId === `toggle:${site.id}` ||
              busyId === `edit:${site.id}` ||
              busyId === `delete:${site.id}`;

            return (
              <div
                key={site.id}
                className={`rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 ${
                  site.optimistic ? "opacity-75" : ""
                }`}
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
                      <input
                        type="url"
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                      <select
                        value={editFrequency}
                        onChange={(e) => setEditFrequency(e.target.value)}
                        aria-label="Edit audit frequency"
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        {FREQUENCY_OPTIONS.map((opt) => {
                          const allowed = planLimits.allowedFrequencies.includes(opt.key);
                          return (
                            <option key={opt.key} value={opt.key} disabled={!allowed}>
                              {opt.label}
                              {!allowed ? " (Upgrade)" : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSaveEdit(site.id)}
                        className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                      >
                        {busyId === `edit:${site.id}` ? "Saving..." : "Save changes"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      {site.optimistic ? (
                        <p className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                          {site.url}
                        </p>
                      ) : (
                        <Link
                          href={`/websites/${site.id}`}
                          className="block truncate text-sm font-semibold text-slate-900 hover:underline sm:text-base"
                        >
                          {site.url}
                        </Link>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span
                          className={`rounded-full border px-2 py-0.5 font-medium ${
                            site.status === "active"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : site.pausedReason === "plan_limit"
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : "border-slate-300 bg-slate-100 text-slate-700"
                          }`}
                        >
                          {site.status === "active"
                            ? "Active"
                            : site.pausedReason === "plan_limit"
                              ? "Paused (plan limit)"
                              : "Paused"}
                        </span>
                        <span>
                          Schedule: {FREQUENCY_LABELS[site.frequency] || site.frequency}
                        </span>
                        <span>Next run: {formatDate(site.nextRunAt)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isDeleting ? (
                        <>
                          <span className="text-xs text-red-700">Delete?</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(site.id)}
                            className="rounded-md bg-red-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleStatus(site)}
                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                          >
                            {site.status === "active" ? "Pause" : "Resume"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEdit(site)}
                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(site.id)}
                            className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3 pt-2 text-xs text-slate-600">
          <span>
            Page {data.page} of {data.totalPages} ({data.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={data.page <= 1 || loadingPage}
              onClick={() => loadPage(data.page - 1)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={data.page >= data.totalPages || loadingPage}
              onClick={() => loadPage(data.page + 1)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

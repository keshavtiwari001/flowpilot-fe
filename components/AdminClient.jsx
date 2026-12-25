"use client";

import { useOptimistic, useState, useTransition } from "react";
import { apiFetch } from "@/lib/api";

export default function AdminClient({ initialData, currentAdminId }) {
  const [data, setData] = useState(initialData);
  const [busyId, setBusyId] = useState("");
  const [loadingPage, setLoadingPage] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [, startTransition] = useTransition();

  const [optimisticUsers, applyOptimistic] = useOptimistic(
    data.items,
    (current, action) =>
      current.map((user) =>
        user.id === action.id ? { ...user, status: action.nextStatus } : user
      )
  );

  async function loadPage(nextPage) {
    setError("");
    setLoadingPage(true);
    try {
      const fresh = await apiFetch(
        `/api/admin/users?page=${nextPage}&limit=${data.limit}`
      );
      setData(fresh);
    } catch (err) {
      setError(err.message || "Could not load users.");
    } finally {
      setLoadingPage(false);
    }
  }

  function handleToggleStatus(targetUser) {
    const nextStatus = targetUser.status === "active" ? "disabled" : "active";
    setError("");
    setNotice("");

    startTransition(async () => {
      applyOptimistic({ id: targetUser.id, nextStatus });
      setBusyId(targetUser.id);
      try {
        const result = await apiFetch(`/api/admin/users/${targetUser.id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        });
        setData((prev) => ({
          ...prev,
          items: prev.items.map((item) =>
            item.id === targetUser.id ? result.user : item
          ),
        }));
        setNotice(
          nextStatus === "disabled"
            ? `${targetUser.email} disabled. Sessions revoked and scheduled audits halted.`
            : `${targetUser.email} re-enabled.`
        );
      } catch (err) {
        setError(err.message || "Could not update account status.");
      } finally {
        setBusyId("");
      }
    });
  }

  return (
    <div className="space-y-4">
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
          Loading users...
        </div>
      ) : optimisticUsers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          No users found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Sites</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {optimisticUsers.map((user) => {
                const isSelf = user.id === currentAdminId;
                const isBusy = busyId === user.id;
                return (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {user.email}
                      {isSelf ? (
                        <span className="ml-2 text-xs text-slate-500">(you)</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 uppercase text-xs text-slate-600">
                      {user.role}
                    </td>
                    <td className="px-4 py-3 uppercase text-xs text-slate-600">
                      {user.plan}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {user.activeWebsiteCount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-semibold uppercase ${
                          user.status === "active"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-red-200 bg-red-50 text-red-700"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isSelf || isBusy}
                        onClick={() => handleToggleStatus(user)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                          user.status === "active"
                            ? "border-red-200 bg-white text-red-700 hover:bg-red-50"
                            : "border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50"
                        }`}
                      >
                        {isBusy
                          ? "Updating..."
                          : user.status === "active"
                            ? "Disable"
                            : "Re-enable"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3 pt-2 text-xs text-slate-600">
          <span>
            Page {data.page} of {data.totalPages} ({data.total} users)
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

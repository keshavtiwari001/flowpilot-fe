"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export default function ApiStatusBadge() {
  const [state, setState] = useState({ status: "loading", label: "Checking API..." });

  useEffect(() => {
    let active = true;

    apiFetch("/api/health")
      .then((data) => {
        if (!active) return;
        const ok = data?.status === "ok" && data?.db === "connected";
        setState({
          status: ok ? "ok" : "error",
          label: ok ? "API & DB Connected" : "API Degraded",
        });
      })
      .catch(() => {
        if (!active) return;
        setState({ status: "error", label: "API Unavailable" });
      });

    return () => {
      active = false;
    };
  }, []);

  const styles =
    state.status === "ok"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : state.status === "error"
        ? "bg-red-50 text-red-700 border-red-200"
        : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${styles}`}
    >
      {state.label}
    </span>
  );
}

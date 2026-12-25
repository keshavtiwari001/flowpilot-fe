"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

const FREQUENCY_LABELS = {
  daily: "Daily",
  hourly: "Hourly",
  "15m": "Every 15 min",
};

const STATUS_BADGES = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  past_due: "border-red-200 bg-red-50 text-red-700",
  cancelled: "border-slate-300 bg-slate-100 text-slate-700",
  halted: "border-red-200 bg-red-50 text-red-700",
};

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function BillingClient({ initialAccount }) {
  const router = useRouter();
  const [account, setAccount] = useState(initialAccount);
  const [busyAction, setBusyAction] = useState("");
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState("");

  const { user, planLimits, plans, billingProvider, subscription } = account;

  async function refreshAccount() {
    const fresh = await apiFetch("/api/me");
    setAccount(fresh);
    router.refresh();
  }

  async function handleSelectPlan(targetPlan) {
    setError("");
    setNotice(null);
    setBusyAction(`plan:${targetPlan}`);

    try {
      const hasActivePaidSub = subscription && subscription.status === "active";

      if (targetPlan === "free" || hasActivePaidSub) {
        const result = await apiFetch("/api/billing/change-plan", {
          method: "POST",
          body: JSON.stringify({ plan: targetPlan }),
        });
        await refreshAccount();
        setNotice({
          type: "success",
          text: `Plan updated to ${result.plan.toUpperCase()}.`,
        });
      } else {
        const result = await apiFetch("/api/billing/checkout", {
          method: "POST",
          body: JSON.stringify({ plan: targetPlan }),
        });
        if (result.checkout?.mode === "razorpay" && result.checkout?.checkoutUrl) {
          window.location.assign(result.checkout.checkoutUrl);
          return;
        }
        await refreshAccount();
        setNotice({
          type: "success",
          text:
            billingProvider === "mock"
              ? `Test checkout created for ${targetPlan.toUpperCase()}. Use the test mode controls below to activate or simulate events.`
              : `Checkout created for ${targetPlan.toUpperCase()}. Complete payment to activate your plan.`,
        });
      }
    } catch (err) {
      setError(err.message || "Could not update billing plan.");
    } finally {
      setBusyAction("");
    }
  }

  async function handleCancel() {
    setError("");
    setNotice(null);
    setBusyAction("cancel");

    try {
      const result = await apiFetch("/api/billing/cancel", { method: "POST" });
      await refreshAccount();
      setNotice({
        type: "info",
        text: `Subscription cancelled. Access continues until ${formatDate(result.subscription?.periodEnd)}.`,
      });
    } catch (err) {
      setError(err.message || "Could not cancel subscription.");
    } finally {
      setBusyAction("");
    }
  }

  async function handleMockEvent(type, plan) {
    setError("");
    setNotice(null);
    setBusyAction(`mock:${type}`);

    try {
      const result = await apiFetch("/api/billing/mock/event", {
        method: "POST",
        body: JSON.stringify({ type, ...(plan ? { plan } : {}) }),
      });
      await refreshAccount();
      setNotice({
        type: type === "payment.failed" || type === "subscription.halted" ? "warning" : "success",
        text: `Processed simulated "${type}" event. Current plan: ${result.plan.toUpperCase()}.`,
      });
    } catch (err) {
      setError(err.message || "Could not simulate billing event.");
    } finally {
      setBusyAction("");
    }
  }

  const canCancel =
    subscription && ["active", "past_due", "pending"].includes(subscription.status);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Current Plan
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              {planLimits.name}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {planLimits.maxWebsites === null
                ? "Unlimited websites"
                : `Up to ${planLimits.maxWebsites} website${planLimits.maxWebsites === 1 ? "" : "s"}`}
              {" · "}
              {FREQUENCY_LABELS[planLimits.minFrequency] || planLimits.minFrequency}
              {" · "}
              {planLimits.aiEnabled ? "AI suggestions included" : "No AI suggestions"}
            </p>
          </div>
          {subscription ? (
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${STATUS_BADGES[subscription.status] || STATUS_BADGES.pending}`}
            >
              {subscription.status.replace("_", " ")}
            </span>
          ) : (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase text-slate-700">
              Free tier
            </span>
          )}
        </div>

        {subscription?.status === "past_due" ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Payment failed. Your 3-day grace period ends on{" "}
            <strong>{formatDate(subscription.graceUntil)}</strong>. After that,
            your account moves to Free and excess websites are paused.
          </div>
        ) : null}

        {subscription?.status === "cancelled" && user.plan !== "free" ? (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Your subscription is cancelled and will remain active until{" "}
            <strong>{formatDate(subscription.periodEnd)}</strong>, then move to Free.
          </div>
        ) : null}

        {canCancel ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">
              Current period ends: {formatDate(subscription.periodEnd)}
            </span>
            <button
              type="button"
              onClick={handleCancel}
              disabled={busyAction !== ""}
              className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
            >
              {busyAction === "cancel" ? "Cancelling..." : "Cancel subscription"}
            </button>
          </div>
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
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            notice.type === "warning"
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : notice.type === "info"
                ? "border-slate-200 bg-slate-50 text-slate-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = user.plan === plan.key;
          const busy = busyAction === `plan:${plan.key}`;
          return (
            <div
              key={plan.key}
              className={`flex flex-col rounded-xl border p-5 shadow-xs ${
                isCurrent
                  ? "border-slate-900 bg-white ring-1 ring-slate-900"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                {isCurrent ? (
                  <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-white">
                    Current
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                ₹{plan.priceInr}
                <span className="text-sm font-normal text-slate-500">/mo</span>
              </p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-600">
                <li>
                  {plan.maxWebsites === null
                    ? "Unlimited websites"
                    : `${plan.maxWebsites} website${plan.maxWebsites === 1 ? "" : "s"}`}
                </li>
                <li>{FREQUENCY_LABELS[plan.minFrequency]} audits</li>
                <li>{plan.aiEnabled ? "AI suggestions" : "No AI suggestions"}</li>
                <li>{plan.priority ? "Priority queue" : "Standard queue"}</li>
              </ul>
              <button
                type="button"
                disabled={isCurrent || busyAction !== ""}
                onClick={() => handleSelectPlan(plan.key)}
                className={`mt-5 w-full rounded-md px-4 py-2 text-sm font-medium disabled:opacity-60 ${
                  isCurrent
                    ? "border border-slate-200 bg-slate-100 text-slate-500"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {isCurrent
                  ? "Active plan"
                  : busy
                    ? "Updating..."
                    : plan.key === "free"
                      ? "Switch to Free"
                      : `Choose ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-600">
        <strong className="text-slate-800">Downgrade rule:</strong> When moving to a
        smaller plan, your oldest websites within the new limit stay active. Extra
        websites are paused with reason <code>plan_limit</code> and faster audit
        schedules reset to the new plan&apos;s minimum. Nothing is deleted.
      </div>

      {billingProvider === "mock" ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900">
            Test Mode Controls (Mock Billing Provider)
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Simulates signed webhook events through the exact same HMAC verification,
            idempotency, and fetch-before-apply pipeline used by Razorpay.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!subscription || busyAction !== ""}
              onClick={() => handleMockEvent("subscription.activated")}
              className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              Simulate payment success
            </button>
            <button
              type="button"
              disabled={!subscription || busyAction !== ""}
              onClick={() => handleMockEvent("payment.failed")}
              className="rounded-md bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            >
              Simulate payment failed (3-day grace)
            </button>
            <button
              type="button"
              disabled={!subscription || busyAction !== ""}
              onClick={() => handleMockEvent("subscription.halted")}
              className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-50"
            >
              Simulate subscription halted
            </button>
          </div>
          {!subscription ? (
            <p className="mt-2 text-xs text-slate-500">
              Start a Pro or Business checkout first to enable event simulation.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

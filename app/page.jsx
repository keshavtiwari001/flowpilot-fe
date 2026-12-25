import Link from "next/link";
import ApiStatusBadge from "@/components/ApiStatusBadge";
import { getCurrentUser } from "@/lib/authServer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <section className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          FlowPilot
        </h1>
        <ApiStatusBadge />
      </div>

      {user ? (
        <div className="mt-6 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Signed in account
            </p>
            <p className="mt-1 break-all text-base font-semibold text-slate-900">
              {user.email}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-slate-700">
                Plan: {user.plan.toUpperCase()}
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-slate-700">
                Role: {user.role.toUpperCase()}
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-700">
                Status: {user.status.toUpperCase()}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/websites"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Manage websites
            </Link>
            <Link
              href="/billing"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Manage billing &amp; plan
            </Link>
          </div>
          <p className="text-sm text-slate-600">
            Automated audit reports, run history, and AI suggestions will be
            connected in the upcoming phases.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm leading-6 text-slate-600 sm:text-base">
            Automated scheduled website audits for SEO, performance, accessibility,
            and technical health — paired with clear AI suggestions on paid plans.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Get started free
            </Link>
            <Link
              href="/login"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Log in
            </Link>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Free</p>
              <p className="mt-1 text-xs text-slate-600">1 website · Daily audit</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Pro</p>
              <p className="mt-1 text-xs text-slate-600">
                10 websites · Hourly · AI
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Business</p>
              <p className="mt-1 text-xs text-slate-600">
                Unlimited · 15 min · Priority AI
              </p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

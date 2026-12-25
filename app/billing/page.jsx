import { redirect } from "next/navigation";
import BillingClient from "@/components/BillingClient";
import { getAccountSnapshot } from "@/lib/authServer";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const account = await getAccountSnapshot();
  if (!account?.user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Billing &amp; Plan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your FlowPilot subscription in test mode.
        </p>
      </div>
      <BillingClient initialAccount={account} />
    </div>
  );
}

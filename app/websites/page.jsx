import { redirect } from "next/navigation";
import WebsitesClient from "@/components/WebsitesClient";
import { getAccountSnapshot, serverApiGet } from "@/lib/authServer";

export const dynamic = "force-dynamic";

export default async function WebsitesPage() {
  const account = await getAccountSnapshot();
  if (!account?.user) {
    redirect("/login");
  }

  const websitesData = (await serverApiGet("/api/websites?page=1&limit=20")) || {
    items: [],
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Websites
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Add live public websites and choose how often FlowPilot audits them.
        </p>
      </div>
      <WebsitesClient
        initialData={websitesData}
        planLimits={account.planLimits}
      />
    </div>
  );
}

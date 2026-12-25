import { notFound, redirect } from "next/navigation";
import WebsiteDetailClient from "@/components/WebsiteDetailClient";
import { getAccountSnapshot, serverApiGet } from "@/lib/authServer";

export const dynamic = "force-dynamic";

export default async function WebsiteDetailPage({ params }) {
  const account = await getAccountSnapshot();
  if (!account?.user) {
    redirect("/login");
  }

  const { id } = await params;
  const siteData = await serverApiGet(`/api/websites/${id}`);
  if (!siteData?.website) {
    notFound();
  }

  const runsData = (await serverApiGet(`/api/websites/${id}/runs?page=1&limit=20`)) || {
    items: [],
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  };

  return (
    <WebsiteDetailClient
      website={siteData.website}
      initialRuns={runsData}
      planLimits={account.planLimits}
    />
  );
}

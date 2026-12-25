import Link from "next/link";
import { redirect } from "next/navigation";
import AdminClient from "@/components/AdminClient";
import { getCurrentUser, serverApiGet } from "@/lib/authServer";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <h1 className="text-lg font-semibold text-red-900">Access denied</h1>
        <p className="mt-2 text-sm text-red-700">
          Administrator privileges are required to view this page.
        </p>
        <Link
          href="/websites"
          className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Go to websites
        </Link>
      </div>
    );
  }

  const usersData = (await serverApiGet("/api/admin/users?page=1&limit=20")) || {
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
          Admin Panel
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          View all accounts and disable or re-enable access.
        </p>
      </div>
      <AdminClient initialData={usersData} currentAdminId={user.id} />
    </div>
  );
}

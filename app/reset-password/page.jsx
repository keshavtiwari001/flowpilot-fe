import Link from "next/link";
import AuthFormShell from "@/components/AuthFormShell";
import ResetPasswordForm from "@/components/ResetPasswordForm";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === "string" ? params.token : "";

  return (
    <AuthFormShell
      title="Set a new password"
      subtitle="Choose a strong password for your FlowPilot account."
      footer={
        <Link href="/login" className="font-medium text-slate-900 hover:underline">
          Back to log in
        </Link>
      }
    >
      <ResetPasswordForm token={token} />
    </AuthFormShell>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import AuthFormShell from "@/components/AuthFormShell";
import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/authServer";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  return (
    <AuthFormShell
      title="Log in to FlowPilot"
      subtitle="Manage your websites, audit schedules, and reports."
      footer={
        <>
          New to FlowPilot?{" "}
          <Link href="/signup" className="font-medium text-slate-900 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthFormShell>
  );
}

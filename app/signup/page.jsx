import Link from "next/link";
import { redirect } from "next/navigation";
import AuthFormShell from "@/components/AuthFormShell";
import SignupForm from "@/components/SignupForm";
import { getCurrentUser } from "@/lib/authServer";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  return (
    <AuthFormShell
      title="Create your account"
      subtitle="Start monitoring your websites automatically on the Free plan."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-slate-900 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthFormShell>
  );
}

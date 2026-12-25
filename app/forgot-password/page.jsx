import Link from "next/link";
import AuthFormShell from "@/components/AuthFormShell";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <AuthFormShell
      title="Forgot your password?"
      subtitle="Enter your email address and we will send a single-use reset link valid for 30 minutes."
      footer={
        <Link href="/login" className="font-medium text-slate-900 hover:underline">
          Back to log in
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthFormShell>
  );
}

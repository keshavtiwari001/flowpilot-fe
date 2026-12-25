import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/authServer";
import "./globals.css";

export const metadata = {
  title: "FlowPilot",
  description: "Automated website audits and practical AI improvement suggestions.",
};

export default async function RootLayout({ children }) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex flex-wrap max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link
              href="/"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              FlowPilot
            </Link>
            <nav className="flex flex-wrap items-center gap-2 sm:gap-3">
              {user ? (
                <>
                  <Link
                    href="/websites"
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:text-sm"
                  >
                    Websites
                  </Link>
                  <Link
                    href="/billing"
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:text-sm"
                  >
                    Billing
                  </Link>
                  {user.role === "admin" ? (
                    <Link
                      href="/admin"
                      className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:text-sm"
                    >
                      Admin
                    </Link>
                  ) : null}
                  <span className="max-w-[140px] truncate text-xs text-slate-600 sm:max-w-none sm:text-sm">
                    {user.email}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium uppercase text-slate-700">
                    {user.plan}
                  </span>
                  <LogoutButton />
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:text-sm"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup"
                    className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 sm:text-sm"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          {children}
        </main>
      </body>
    </html>
  );
}

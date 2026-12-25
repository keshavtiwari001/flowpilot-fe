export default function AuthFormShell({ title, subtitle, children, footer }) {
  return (
    <section className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
      <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
      ) : null}
      <div className="mt-6">{children}</div>
      {footer ? (
        <div className="mt-6 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
          {footer}
        </div>
      ) : null}
    </section>
  );
}

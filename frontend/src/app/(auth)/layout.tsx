export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />
      </div>
      <div className="relative w-full max-w-md px-4">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/25">
            <span className="text-2xl font-bold text-primary-foreground">T</span>
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">Trainer Management System</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage your training institute efficiently</p>
        </div>
        <div className="rounded-xl border bg-card/80 backdrop-blur-xl shadow-xl shadow-black/5 p-6 sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStaff } from "@/lib/session";
import { logout } from "./actions";
import { Dashboard } from "@/components/dashboard";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AuthedHome />
    </Suspense>
  );
}

async function AuthedHome() {
  const me = await getCurrentStaff();
  if (!me) redirect("/login");

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/80 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/80">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white">₮</span>
            <span className="font-semibold tracking-tight">Урамшуулал</span>
          </div>
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate text-sm text-zinc-500 dark:text-zinc-400">{me.name}</span>
            <ThemeToggle />
            <form action={logout}>
              <button type="submit" className="btn-ghost">Гарах</button>
            </form>
          </div>
        </div>
      </header>
      <Dashboard />
    </>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl animate-pulse px-4 py-6">
      <div className="mb-6 h-8 w-32 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-12 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

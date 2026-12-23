import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStaff } from "@/lib/session";
import { ThemeToggle } from "@/components/theme-toggle";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Нэвтрэх · Урамшуулал" };

export default function LoginPage() {
  return (
    <main className="relative flex flex-1 items-center justify-center px-4 py-10">
      <div className="absolute top-3 right-3">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-indigo-600 text-2xl font-bold text-white shadow-lg shadow-indigo-600/30">
            ₮
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Урамшуулал</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Урамшуулал олгох, хянахын тулд нэвтэрнэ үү</p>
        </div>
        <Suspense fallback={null}>
          <RedirectIfLoggedIn />
        </Suspense>
        <LoginForm />
      </div>
    </main>
  );
}

async function RedirectIfLoggedIn() {
  if (await getCurrentStaff()) redirect("/");
  return null;
}

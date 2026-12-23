"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Нэвтрэх нэр</span>
        <input
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          required
          defaultValue={state?.username}
          className="input"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Нууц үг</span>
        <input name="password" type="password" autoComplete="current-password" required className="input" />
      </label>
      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Нэвтэрч байна…" : "Нэвтрэх"}
      </button>
    </form>
  );
}

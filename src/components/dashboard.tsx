"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BONUS_AMOUNTS, bonusStyle, formatBonus } from "@/lib/bonus";
import type { BonusDTO, MemberDTO } from "@/lib/types";

/** How often open screens check for changes made by other staff. */
const POLL_MS = 3000;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  if (res.status === 401) {
    // Session expired: a full reload drops all client state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login";
    throw new Error("Нэвтрээгүй байна");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Алдаа гарлаа");
  return data as T;
}

const dateFormat = new Intl.DateTimeFormat("mn-MN", { dateStyle: "medium", timeStyle: "short" });

export function Dashboard() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MemberDTO[]>([]);
  const [searching, setSearching] = useState(true);
  const [selected, setSelected] = useState<MemberDTO | null>(null);
  const [live, setLive] = useState(false);
  const [flashIds, setFlashIds] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState<{ text: string; kind: "ok" | "error" } | null>(null);

  const queryRef = useRef(query);
  const selectedRef = useRef<MemberDTO | null>(null);
  const resultsRef = useRef<MemberDTO[]>([]);
  useEffect(() => {
    queryRef.current = query;
    selectedRef.current = selected;
    resultsRef.current = results;
  });

  const showToast = useCallback((text: string, kind: "ok" | "error" = "ok") => {
    setToast({ text, kind });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 3000);
  }, []);

  const flash = useCallback((id: number) => {
    setFlashIds((s) => new Set(s).add(id));
    window.setTimeout(() => setFlashIds((s) => { const n = new Set(s); n.delete(id); return n; }), 1700);
  }, []);

  const runSearch = useCallback(async (q: string, signal?: AbortSignal) => {
    const data = await api<{ members: MemberDTO[] }>(`/api/members?q=${encodeURIComponent(q)}`, { signal });
    // Ignore answers for a query the user has already changed.
    if (q === queryRef.current) setResults(data.members);
    return data.members;
  }, []);

  /** Puts a fresh copy of one member into the list and the open panel. */
  const applyMember = useCallback((m: MemberDTO) => {
    setResults((list) => list.map((x) => (x.id === m.id ? m : x)));
    setSelected((cur) => (cur?.id === m.id ? m : cur));
  }, []);

  // Search as you type.
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      runSearch(query, controller.signal)
        .catch((e) => e.name !== "AbortError" && showToast(e.message, "error"))
        .finally(() => !controller.signal.aborted && setSearching(false));
    }, query ? 200 : 0);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, runSearch, showToast]);

  /** Reloads the list and the open person, and highlights bonuses that are new since last time. */
  const refresh = useCallback(async () => {
    const known = new Set(
      [...resultsRef.current, ...(selectedRef.current ? [selectedRef.current] : [])].flatMap((m) => m.bonuses.map((b) => b.id)),
    );
    const selectedId = selectedRef.current?.id;
    const [searched, opened] = await Promise.all([
      runSearch(queryRef.current),
      selectedId ? api<{ member: MemberDTO }>(`/api/members/${selectedId}`).catch(() => null) : null,
    ]);
    if (opened) applyMember(opened.member);
    const fresh = [...searched, ...(opened ? [opened.member] : [])].flatMap((m) => m.bonuses);
    for (const b of fresh) if (!known.has(b.id)) flash(b.id);
  }, [applyMember, flash, runSearch]);

  // Near real-time updates: every few seconds ask the server whether anything changed.
  // Only a tiny version number is fetched; the lists reload only when it moves.
  useEffect(() => {
    let lastVersion: number | null = null;
    let timer: number | undefined;
    let running = false;
    let stopped = false;

    const tick = async () => {
      if (running) return;
      running = true;
      window.clearTimeout(timer);
      try {
        if (document.visibilityState === "visible") {
          const { version } = await api<{ version: number }>("/api/version");
          setLive(true);
          if (lastVersion !== null && version !== lastVersion) await refresh();
          lastVersion = version;
        }
      } catch {
        setLive(false);
      } finally {
        running = false;
        if (!stopped) timer = window.setTimeout(tick, POLL_MS);
      }
    };

    // Check straight away when the tab comes back into view.
    const onVisible = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVisible);
    tick();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const openMember = useCallback(
    async (m: MemberDTO) => {
      setSelected(m);
      try {
        const { member } = await api<{ member: MemberDTO }>(`/api/members/${m.id}`);
        applyMember(member);
      } catch (e) {
        showToast((e as Error).message, "error");
      }
    },
    [applyMember, showToast],
  );

  const trimmed = query.trim();
  const exactMatch = results.some((m) => m.name.toLowerCase() === trimmed.toLowerCase());

  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:py-8">
      {/* Search + results */}
      <section className={selected ? "hidden lg:block" : ""}>
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold tracking-tight">Хүн хайх</h1>
          <LiveBadge live={live} />
        </div>

        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearching(true);
            }}
            placeholder="Нэрээр хайх…"
            aria-label="Нэрээр хайх"
            className="input pl-11"
            autoComplete="off"
          />
        </div>

        <p className="mt-3 mb-2 text-xs font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
          {trimmed ? (searching ? "Хайж байна…" : `${results.length} илэрц`) : "Сүүлийн үйл ажиллагаа"}
        </p>

        <ul className="space-y-2">
          {results.map((m) => (
            <li key={m.id}>
              <MemberCard member={m} active={m.id === selected?.id} flashIds={flashIds} onSelect={() => openMember(m)} />
            </li>
          ))}
        </ul>

        {!searching && results.length === 0 && !trimmed && (
          <p className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700">
            Одоогоор хүн бүртгэгдээгүй байна. Дээр нэр бичиж эхний хүнээ нэмнэ үү.
          </p>
        )}

        {trimmed && !searching && !exactMatch && (
          <AddMember
            key={trimmed}
            initialName={trimmed}
            onAdded={(m) => {
              setResults((list) => [m, ...list.filter((x) => x.id !== m.id)]);
              setSelected(m);
              showToast(`${m.name} нэмэгдлээ`);
            }}
            onError={(msg) => showToast(msg, "error")}
          />
        )}
      </section>

      {/* Selected person */}
      <section className={selected ? "" : "hidden lg:block"}>
        {selected ? (
          <MemberPanel
            key={selected.id}
            member={selected}
            flashIds={flashIds}
            onBack={() => setSelected(null)}
            onChanged={applyMember}
            onToast={showToast}
          />
        ) : (
          <div className="sticky top-22 flex h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 text-center text-zinc-500 dark:border-zinc-700">
            <GiftIcon className="mb-3 size-10 text-zinc-300 dark:text-zinc-600" />
            <p className="font-medium">Хүн сонгоно уу</p>
            <p className="text-sm">урамшууллыг нь харах, шинээр олгохын тулд</p>
          </div>
        )}
      </section>

      {toast && (
        <div
          role="status"
          className={`fixed inset-x-4 bottom-4 z-50 mx-auto max-w-sm rounded-xl px-4 py-3 text-center text-sm font-medium text-white shadow-lg sm:bottom-6 ${
            toast.kind === "ok" ? "bg-zinc-900 dark:bg-zinc-700" : "bg-red-600"
          }`}
        >
          {toast.text}
        </div>
      )}
    </main>
  );
}

function MemberCard({
  member,
  active,
  flashIds,
  onSelect,
}: {
  member: MemberDTO;
  active: boolean;
  flashIds: Set<number>;
  onSelect: () => void;
}) {
  const shown = member.bonuses.slice(0, 10);
  const hidden = member.bonuses.length - shown.length;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-2xl border p-4 text-left transition hover:border-indigo-300 hover:shadow-sm focus-visible:ring-4 focus-visible:ring-indigo-500/20 focus-visible:outline-none ${
        active
          ? "border-indigo-500 bg-indigo-50/60 dark:border-indigo-500 dark:bg-indigo-950/40"
          : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={member.name} />
          <div className="min-w-0">
            <p className="truncate font-medium">{member.name}</p>
          </div>
        </div>
        <span className="shrink-0 text-xs text-zinc-500">
          {member.bonuses.length} урамшуулал
        </span>
      </div>
      {shown.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {shown.map((b) => (
            <BonusChip key={b.id} amount={b.amount} flash={flashIds.has(b.id)} small />
          ))}
          {hidden > 0 && <span className="self-center text-xs text-zinc-500">+{hidden} бусад</span>}
        </div>
      )}
    </button>
  );
}

function MemberPanel({
  member,
  flashIds,
  onBack,
  onChanged,
  onToast,
}: {
  member: MemberDTO;
  flashIds: Set<number>;
  onBack: () => void;
  onChanged: (m: MemberDTO) => void;
  onToast: (text: string, kind?: "ok" | "error") => void;
}) {
  const [amount, setAmount] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (amount === null || saving) return;
    setSaving(true);
    try {
      const data = await api<{ member: MemberDTO }>("/api/bonuses", {
        method: "POST",
        body: JSON.stringify({ memberId: member.id, amount, note: note || undefined }),
      });
      onChanged(data.member);
      onToast(`${member.name}: ${formatBonus(amount)} урамшуулал хадгалагдлаа`);
      setAmount(null);
      setNote("");
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove(b: BonusDTO) {
    if (!window.confirm(`${dateFormat.format(b.createdAt)}-нд олгосон ${formatBonus(b.amount)} урамшууллыг устгах уу?`)) return;
    try {
      const data = await api<{ member: MemberDTO }>(`/api/bonuses/${b.id}`, { method: "DELETE" });
      onChanged(data.member);
      onToast("Урамшуулал устгагдлаа");
    } catch (e) {
      onToast((e as Error).message, "error");
    }
  }

  return (
    <div className="space-y-5 lg:sticky lg:top-22">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className="btn-ghost -ml-2 lg:hidden" aria-label="Хайлт руу буцах">
          <BackIcon className="size-5" /> Буцах
        </button>
      </div>

      <div className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <Avatar name={member.name} large />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-semibold tracking-tight">{member.name}</h2>
        </div>
        <button type="button" onClick={onBack} className="btn-ghost hidden lg:inline-flex" aria-label="Хаах">
          ✕
        </button>
      </div>

      {/* Give a bonus */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="mb-3 font-semibold">Урамшуулал олгох</h3>
        <div role="radiogroup" aria-label="Урамшууллын дүн" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {BONUS_AMOUNTS.map((a) => {
            const on = amount === a;
            return (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setAmount(on ? null : a)}
                className={`rounded-xl px-2 py-3 text-base font-semibold ring-1 transition active:scale-95 ${
                  on
                    ? "bg-indigo-600 text-white ring-indigo-600 shadow-md shadow-indigo-600/25"
                    : `${bonusStyle(a)} hover:brightness-95`
                }`}
              >
                {formatBonus(a)}
              </button>
            );
          })}
        </div>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          placeholder="Тэмдэглэл (заавал биш)"
          aria-label="Тэмдэглэл"
          className="input mt-3"
        />
        <button type="button" onClick={save} disabled={amount === null || saving} className="btn-primary mt-3 w-full py-3 text-base">
          {saving ? "Хадгалж байна…" : amount === null ? "Дүнгээ сонгоно уу" : `${formatBonus(amount)} урамшуулал хадгалах`}
        </button>
      </div>

      {/* Taken bonuses, each one listed on its own */}
      <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <h3 className="font-semibold">Авсан урамшуулал</h3>
          <span className="text-sm text-zinc-500">{member.bonuses.length}</span>
        </div>
        {member.bonuses.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-zinc-500">Одоогоор урамшуулал аваагүй байна.</p>
        ) : (
          <ul className="max-h-[28rem] divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800">
            {member.bonuses.map((b) => (
              <li
                key={b.id}
                className={`group flex items-center gap-3 px-5 py-3 ${flashIds.has(b.id) ? "flash-in" : ""}`}
              >
                <BonusChip amount={b.amount} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{dateFormat.format(b.createdAt)}</p>
                  <p className="truncate text-xs text-zinc-500">
                    {b.givenByName ? `Олгосон: ${b.givenByName}` : ""}
                    {b.note ? ` · ${b.note}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(b)}
                  className="rounded-lg p-2 text-zinc-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-red-950"
                  aria-label={`${formatBonus(b.amount)} урамшуулал устгах`}
                >
                  <TrashIcon className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function AddMember({
  initialName,
  onAdded,
  onError,
}: {
  initialName: string;
  onAdded: (m: MemberDTO) => void;
  onError: (msg: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { member } = await api<{ member: MemberDTO }>("/api/members", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      onAdded(member);
    } catch (err) {
      onError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mt-3 space-y-2 rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/50 p-4 dark:border-indigo-800 dark:bg-indigo-950/30"
    >
      <p className="text-sm font-medium">Шинэ хүн нэмэх</p>
      <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} aria-label="Нэр" className="input" />
      <button type="submit" disabled={saving || !name.trim()} className="btn-primary w-full">
        {saving ? "Нэмж байна…" : `+ ${name.trim() || "Хүн"} нэмэх`}
      </button>
    </form>
  );
}

function BonusChip({ amount, flash, small }: { amount: number; flash?: boolean; small?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-semibold tabular-nums ring-1 ring-inset ${bonusStyle(amount)} ${
        small ? "min-w-12 px-2 py-0.5 text-xs" : "min-w-16 px-2.5 py-1 text-sm"
      } ${flash ? "flash-in" : ""}`}
    >
      {formatBonus(amount)}
    </span>
  );
}

function Avatar({ name, large }: { name: string; large?: boolean }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 font-semibold text-white ${
        large ? "size-14 text-lg" : "size-10 text-sm"
      }`}
    >
      {initials || "?"}
    </span>
  );
}

function LiveBadge({ live }: { live: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500" title={live ? "Шинэчлэл шууд ирж байна" : "Дахин холбогдож байна…"}>
      <span className="relative flex size-2">
        {live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
        <span className={`relative inline-flex size-2 rounded-full ${live ? "bg-emerald-500" : "bg-zinc-400"}`} />
      </span>
      {live ? "Шууд" : "Холболтгүй"}
    </span>
  );
}

type IconProps = { className?: string };
const SearchIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className} aria-hidden>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" strokeLinecap="round" />
  </svg>
);
const BackIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className} aria-hidden>
    <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const TrashIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className} aria-hidden>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const GiftIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
    <path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z" strokeLinejoin="round" />
  </svg>
);

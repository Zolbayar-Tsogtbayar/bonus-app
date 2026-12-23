/** The only bonus amounts that can be given. */
export const BONUS_AMOUNTS = [20_000, 50_000, 150_000, 300_000, 500_000, 800_000, 1_500_000] as const;

export type BonusAmount = (typeof BONUS_AMOUNTS)[number];

export function isBonusAmount(value: unknown): value is BonusAmount {
  return typeof value === "number" && (BONUS_AMOUNTS as readonly number[]).includes(value);
}

/** 20000 -> "20K", 1500000 -> "1.5M" */
export function formatBonus(amount: number): string {
  if (amount >= 1_000_000) return `${+(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1_000) return `${+(amount / 1_000).toFixed(1)}K`;
  return String(amount);
}

/** Tailwind classes giving each tier its own colour, so separate bonuses are easy to tell apart. */
export const BONUS_STYLES: Record<BonusAmount, string> = {
  20_000: "bg-slate-100 text-slate-700 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600",
  50_000: "bg-sky-100 text-sky-800 ring-sky-300 dark:bg-sky-950 dark:text-sky-200 dark:ring-sky-700",
  150_000: "bg-emerald-100 text-emerald-800 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-700",
  300_000: "bg-amber-100 text-amber-800 ring-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-700",
  500_000: "bg-orange-100 text-orange-800 ring-orange-300 dark:bg-orange-950 dark:text-orange-200 dark:ring-orange-700",
  800_000: "bg-rose-100 text-rose-800 ring-rose-300 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-700",
  1_500_000: "bg-violet-100 text-violet-800 ring-violet-300 dark:bg-violet-950 dark:text-violet-200 dark:ring-violet-700",
};

export function bonusStyle(amount: number): string {
  return isBonusAmount(amount) ? BONUS_STYLES[amount] : BONUS_STYLES[20_000];
}

export const field =
  "h-12 w-full rounded-xl border-2 border-input bg-card px-4 text-base outline-none focus:border-ring focus:ring-4 focus:ring-ring/25";
export const btn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-base font-semibold text-primary-foreground hover:bg-primary/90";
export const btnGhost =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-primary bg-card px-5 text-base font-semibold text-primary hover:bg-primary-soft";
export const btnDanger =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-danger bg-card px-5 text-base font-semibold text-danger hover:bg-danger-soft";
export const th =
  "px-4 py-3 text-left text-sm font-semibold text-muted-foreground";
export const td = "px-4 py-3 text-base align-top";

export function PageTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-6 space-y-1">
      <h1 className="text-[28px] leading-tight font-bold">{title}</h1>
      {subtitle && <p className="text-muted-foreground text-lg">{subtitle}</p>}
    </header>
  );
}

export function Banner({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <p
      role={error ? "alert" : "status"}
      className={`mb-4 rounded-2xl px-4 py-3 text-base font-medium ${error ? "bg-danger-soft text-danger" : "bg-success-soft text-success"}`}
    >
      {error ?? ok}
    </p>
  );
}

export type Flash = Promise<{ ok?: string; error?: string }>;

// Flash + isian formulir yang dikembalikan lewat URL agar tidak perlu diketik ulang.
export type FlashWith<K extends string> = Promise<
  { ok?: string; error?: string } & Partial<Record<K, string>>
>;

export function EmptyState({
  title,
  hint,
  href,
  hrefLabel,
}: {
  title: string;
  hint: string;
  href?: string;
  hrefLabel?: string;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-dashed p-6 text-center">
      <p className="font-medium">{title}</p>
      <p className="text-muted-foreground text-sm">{hint}</p>
      {href && hrefLabel && (
        <a href={href} className={btnGhost}>
          {hrefLabel}
        </a>
      )}
    </div>
  );
}

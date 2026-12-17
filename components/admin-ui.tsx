export const field =
  "h-12 w-full rounded-xl border-2 border-input bg-background px-4 text-base outline-none focus:border-ring focus:ring-4 focus:ring-ring/25";
export const btn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-base font-semibold text-primary-foreground hover:bg-primary/90";
export const btnGhost =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-border-strong bg-card px-5 text-base font-semibold text-foreground hover:bg-primary-soft";
export const btnDanger =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-danger bg-card px-5 text-base font-semibold text-danger hover:bg-danger-soft";
// Tombol aksi di dalam baris tabel (Figma: Ubah / Reset password / Nonaktifkan).
export const btnRow =
  "inline-flex h-10 items-center justify-center rounded-2xl border-[1.5px] border-border-strong bg-card px-3.5 text-base font-bold text-foreground hover:bg-primary-soft";
export const btnRowDanger =
  "inline-flex h-10 items-center justify-center rounded-2xl border-[1.5px] border-danger bg-card px-3.5 text-base font-bold text-danger hover:bg-danger-soft";
// Tombol utama berbentuk pil di kepala halaman / panel samping.
export const btnPill =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[22px] bg-primary px-5 text-base font-bold text-primary-foreground hover:bg-primary/90";
export const btnPillGhost =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[22px] border-[1.5px] border-border-strong bg-card px-5 text-base font-bold text-foreground hover:bg-primary-soft";
export const label = "block text-base font-bold";
export const th =
  "px-4 py-3.5 text-left text-sm font-bold text-muted-foreground";
export const td = "px-4 py-3.5 text-base align-middle";

export function PageTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[34px] leading-tight font-extrabold">{title}</h1>
        {action}
      </div>
      {subtitle && (
        <p className="text-muted-foreground text-[17px] font-medium">
          {subtitle}
        </p>
      )}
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

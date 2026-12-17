import Link from "next/link";
import { auth } from "@/auth";
import { StatusBadge, attendanceBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { fmtTime } from "@/lib/format";
import { wibDateKey } from "@/lib/work-time";

function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const next =
    m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  return {
    start: new Date(`${month}-01T00:00:00+07:00`),
    end: new Date(`${next}-01T00:00:00+07:00`),
    next,
    prev: m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`,
  };
}

const monthLabel = (month: string) =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    month: "long",
    year: "numeric",
  }).format(new Date(`${month}-15T12:00:00+07:00`));

export default async function RiwayatPage({
  searchParams,
}: {
  searchParams: Promise<{ bulan?: string }>;
}) {
  const session = await auth();
  const { bulan } = await searchParams;
  const current = wibDateKey(new Date()).slice(0, 7);
  const month =
    bulan && /^\d{4}-(0[1-9]|1[0-2])$/.test(bulan) ? bulan : current;
  const { start, end } = monthRange(month);

  const records = await db.attendance.findMany({
    where: { userId: session!.user.id, capturedAt: { gte: start, lt: end } },
    orderBy: { capturedAt: "asc" },
  });

  const byDay = new Map<string, typeof records>();
  for (const r of records) {
    const k = wibDateKey(r.capturedAt);
    (byDay.get(k) ?? byDay.set(k, []).get(k)!).push(r);
  }
  const days = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const todayKey = wibDateKey(new Date());

  let hadir = 0;
  let terlambat = 0;
  let dinas = 0;
  for (const [, recs] of days) {
    const i = recs.find((r) => r.type === "IN" && r.status !== "REJECTED");
    if (!i) continue;
    if (i.category === "DINAS_LUAR") {
      if (i.status === "APPROVED") dinas++;
    } else {
      hadir++;
      if (i.status === "LATE") terlambat++;
    }
  }

  // Tiga bulan terakhir sebagai tombol pilihan; bulan yang dipilih (bila lebih lama) ikut ditampilkan.
  const shift = (ym: string, d: number) => {
    const [y, m] = ym.split("-").map(Number);
    const t = y * 12 + (m - 1) + d;
    return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
  };
  const chips = [shift(current, -2), shift(current, -1), current];
  if (!chips.includes(month)) chips.unshift(month);
  const chipLabel = (ym: string) =>
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      month: "short",
      ...(ym === current ? { year: "numeric" } : {}),
    }).format(new Date(`${ym}-15T12:00:00+07:00`));
  const dayParts = (key: string) => {
    const d = new Date(`${key}T12:00:00+07:00`);
    return {
      day: d.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric" }),
      weekday: d.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", weekday: "short" }),
    };
  };

  return (
    <div className="space-y-5">
      <h1 className="text-[32px] leading-tight font-extrabold">Riwayat</h1>

      <nav aria-label="Pilih bulan" className="flex flex-wrap gap-2.5">
        {chips.map((ym) => (
          <Link
            key={ym}
            href={`/riwayat?bulan=${ym}`}
            aria-current={ym === month ? "page" : undefined}
            aria-label={monthLabel(ym)}
            className={
              ym === month
                ? "bg-primary text-primary-foreground rounded-full px-[18px] py-2.5 text-base font-bold capitalize"
                : "border-border-strong text-foreground rounded-full border-2 px-[18px] py-2 text-base font-bold capitalize"
            }
          >
            {chipLabel(ym)}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-3 gap-2.5">
        {[
          ["Hadir", hadir, "bg-success-soft text-success"],
          ["Terlambat", terlambat, "bg-warning-soft text-warning"],
          ["Dinas Luar", dinas, "bg-info-soft text-info"],
        ].map(([label, n, c]) => (
          <div key={label as string} className={`rounded-[20px] p-3.5 ${c}`}>
            <p className="text-[32px] leading-none font-extrabold tabular-nums">
              {n}
            </p>
            <p className="mt-2 text-base font-bold">{label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {days.map(([key, recs]) => {
          const inRec = recs.find(
            (r) => r.type === "IN" && r.status !== "REJECTED",
          );
          const outRec = recs.find(
            (r) => r.type === "OUT" && r.status !== "REJECTED",
          );
          const rejected = recs.filter((r) => r.status === "REJECTED");
          const badge = inRec ? attendanceBadge(inRec) : null;
          return (
            <article key={key} className="flex items-start gap-3">
              <div className="bg-card border-border flex w-[58px] shrink-0 flex-col items-center rounded-2xl border px-1 py-2.5">
                <span className="text-2xl leading-none font-extrabold tabular-nums">
                  {dayParts(key).day}
                </span>
                <span className="text-muted-foreground mt-1 text-base font-semibold capitalize">
                  {dayParts(key).weekday}
                </span>
              </div>
              <div className="bg-card border-border min-w-0 flex-1 space-y-2.5 rounded-[20px] border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {badge && (
                    <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                  )}
                  {inRec && !outRec && key < todayKey && (
                    <StatusBadge tone="neutral">Tidak absen pulang</StatusBadge>
                  )}
                </div>
                <p className="flex flex-wrap gap-x-5 text-base font-bold">
                  <span>
                    Masuk{" "}
                    <span className="tabular-nums">
                      {inRec ? fmtTime(inRec.capturedAt) : "--:--"}
                    </span>
                  </span>
                  <span>
                    Pulang{" "}
                    <span className="tabular-nums">
                      {outRec ? fmtTime(outRec.capturedAt) : "--:--"}
                    </span>
                  </span>
                </p>
                {rejected.map((r) => (
                  <p key={r.id} className="text-danger text-base">
                    Ditolak ({fmtTime(r.capturedAt)}):{" "}
                    {r.decisionNote ?? "tidak valid"}
                  </p>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {days.length === 0 && (
        <div className="bg-card border-border space-y-2 rounded-2xl border border-dashed p-8 text-center">
          <p className="text-xl font-bold">Belum ada presensi bulan ini</p>
          <p className="text-muted-foreground text-lg">
            Riwayat muncul setelah Anda melakukan Absen Masuk.
          </p>
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            Ke Beranda untuk Absen
          </Link>
        </div>
      )}
    </div>
  );
}

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { auth } from "@/auth";
import { StatusBadge, attendanceBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { fmtDateKey, fmtTime } from "@/lib/format";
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
  const { start, end, next, prev } = monthRange(month);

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

  const nav = buttonVariants({ variant: "outline", size: "default" });

  return (
    <div className="space-y-5">
      <h1 className="text-[26px] leading-tight font-bold">Riwayat kehadiran</h1>

      <nav
        aria-label="Pilih bulan"
        className="flex items-center justify-between gap-2"
      >
        <Link
          href={`/riwayat?bulan=${prev}`}
          className={nav}
          aria-label="Bulan sebelumnya"
        >
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
        <p className="text-xl font-bold capitalize">{monthLabel(month)}</p>
        {next <= current ? (
          <Link
            href={`/riwayat?bulan=${next}`}
            className={nav}
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="size-6" aria-hidden />
          </Link>
        ) : (
          <span className="w-[56px]" aria-hidden />
        )}
      </nav>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          ["Hadir", hadir, "text-success"],
          ["Terlambat", terlambat, "text-warning"],
          ["Dinas Luar", dinas, "text-info"],
        ].map(([label, n, c]) => (
          <div
            key={label as string}
            className="bg-card border-border rounded-2xl border p-3"
          >
            <p className={`text-3xl font-bold tabular-nums ${c}`}>{n}</p>
            <p className="text-muted-foreground text-base">{label}</p>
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
            <article
              key={key}
              className="bg-card border-border space-y-3 rounded-2xl border p-4"
            >
              <p className="text-lg font-bold">{fmtDateKey(key)}</p>
              <div className="flex flex-wrap items-center gap-2">
                {badge && (
                  <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                )}
                {inRec && !outRec && key < todayKey && (
                  <StatusBadge tone="neutral">Tidak absen pulang</StatusBadge>
                )}
              </div>
              <p className="text-muted-foreground text-lg">
                Masuk{" "}
                <span className="text-foreground font-semibold tabular-nums">
                  {inRec ? fmtTime(inRec.capturedAt) : "--:--"}
                </span>
                {"  ·  "}Pulang{" "}
                <span className="text-foreground font-semibold tabular-nums">
                  {outRec ? fmtTime(outRec.capturedAt) : "--:--"}
                </span>
              </p>
              {rejected.map((r) => (
                <p key={r.id} className="text-danger text-base">
                  Ditolak ({fmtTime(r.capturedAt)}):{" "}
                  {r.decisionNote ?? "tidak valid"}
                </p>
              ))}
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

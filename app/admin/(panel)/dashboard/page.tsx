import Link from "next/link";
import {
  Briefcase,
  CircleCheck,
  CircleX,
  ClipboardList,
  Clock,
} from "lucide-react";
import { PageTitle, btn, td, th } from "@/components/admin-ui";
import { StatusBadge, attendanceBadge } from "@/components/status-badge";
import { dayRange } from "@/lib/attendance-service";
import { db } from "@/lib/db";
import { fmtDate, fmtTime } from "@/lib/format";
import { sumRecap } from "@/lib/report";
import { loadRecap } from "@/lib/report-service";
import { isWorkday, wibDateKey } from "@/lib/work-time";

export default async function AdminDashboardPage() {
  const now = new Date();
  const today = wibDateKey(now);
  const { start, end } = dayRange(now);
  const [recap, holidays, activeUsers, latest] = await Promise.all([
    loadRecap({ from: today, to: today, now }),
    db.holiday.findMany(),
    db.user.count({ where: { isActive: true } }),
    db.attendance.findMany({
      where: {
        type: "IN",
        status: { not: "REJECTED" },
        capturedAt: { gte: start, lt: end },
      },
      orderBy: { capturedAt: "desc" },
      take: 8,
      include: { user: true, location: true },
    }),
  ]);
  const t = sumRecap(recap.rows);
  const workday = isWorkday(now, holidays);
  const present = t.hadir + t.dinasLuar;

  const cards = [
    {
      label: "Hadir",
      value: t.hadir,
      Icon: CircleCheck,
      bubble: "bg-success-soft text-success",
    },
    {
      label: "Terlambat",
      value: t.terlambat,
      Icon: Clock,
      bubble: "bg-warning-soft text-warning",
    },
    {
      label: "Dinas Luar",
      value: t.dinasLuar,
      Icon: Briefcase,
      bubble: "bg-info-soft text-info",
    },
    {
      label: "Izin / Sakit",
      value: t.izinSakit,
      Icon: ClipboardList,
      bubble: "bg-muted text-muted-foreground",
    },
    {
      label: "Alpha",
      value: t.alpha,
      Icon: CircleX,
      bubble: "bg-danger-soft text-danger",
    },
  ];

  return (
    <>
      <PageTitle
        title="Dashboard"
        subtitle={`${fmtDate(now)}${workday ? "" : " · hari non-kerja"}`}
      />

      {t.pending > 0 && (
        <section className="bg-info-soft mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <Briefcase className="text-info size-7" aria-hidden />
            <div>
              <p className="text-lg font-bold">
                {t.pending} Dinas Luar menunggu verifikasi
              </p>
              <p className="text-muted-foreground text-base">
                Tinjau foto dan catatan, lalu setujui atau tolak.
              </p>
            </div>
          </div>
          <Link href="/admin/verifikasi" className={btn}>
            Tinjau sekarang
          </Link>
        </section>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map(({ label, value, Icon, bubble }) => (
          <section
            key={label}
            className="bg-card border-border space-y-3 rounded-2xl border p-5"
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex size-11 items-center justify-center rounded-xl ${bubble}`}
              >
                <Icon className="size-6" aria-hidden />
              </span>
              <p className="text-muted-foreground text-base font-semibold">
                {label}
              </p>
            </div>
            <p className="text-[32px] leading-none font-bold tabular-nums">
              {value}
            </p>
            <p className="text-muted-foreground text-sm">
              dari {activeUsers} pegawai
            </p>
          </section>
        ))}
      </div>
      <p className="text-muted-foreground mt-3 text-sm">
        Alpha hari ini baru dihitung setelah jam kerja berakhir (Senin–Kamis
        15.30, Jumat 14.30). Hadir + Dinas Luar saat ini: {present} dari{" "}
        {activeUsers} pegawai.
      </p>

      <h2 className="mt-8 mb-3 text-xl font-bold">Presensi terbaru hari ini</h2>
      <div className="bg-card border-border overflow-x-auto rounded-2xl border">
        <table className="w-full">
          <thead>
            <tr className="border-border border-b">
              <th className={th}>Nama</th>
              <th className={th}>Jam</th>
              <th className={th}>Status</th>
              <th className={th}>Lokasi</th>
            </tr>
          </thead>
          <tbody>
            {latest.map((a) => {
              const b = attendanceBadge(a);
              return (
                <tr key={a.id} className="border-border border-b last:border-0">
                  <td className={td}>
                    <span className="font-semibold">{a.user.name}</span>
                    <span className="text-muted-foreground block text-sm">
                      {a.user.nip}
                    </span>
                  </td>
                  <td className={`${td} tabular-nums`}>
                    {fmtTime(a.capturedAt)}
                  </td>
                  <td className={td}>
                    <StatusBadge tone={b.tone}>{b.label}</StatusBadge>
                  </td>
                  <td className={td}>{a.location?.name ?? "Dinas Luar"}</td>
                </tr>
              );
            })}
            {latest.length === 0 && (
              <tr>
                <td className={td} colSpan={4}>
                  Belum ada presensi masuk hari ini. Data muncul setelah pegawai
                  melakukan Absen Masuk.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

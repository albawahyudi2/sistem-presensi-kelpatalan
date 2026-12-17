import { MapPin } from "lucide-react";
import { auth } from "@/auth";
import { AttendancePanel } from "@/components/attendance-panel";
import { LiveClock } from "@/components/live-clock";
import { OfflineSync } from "@/components/offline-sync";
import { WeekStrip, type WeekDay } from "@/components/week-strip";
import { db } from "@/lib/db";
import { getTodayState } from "@/lib/attendance-service";
import { fmtTime } from "@/lib/format";
import { isWorkday, toWib, wibDateKey } from "@/lib/work-time";

function greeting(now: Date): string {
  const h = toWib(now).getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

/** Tujuh tanggal (Senin-Minggu) pada minggu yang memuat `todayKey`. */
function weekKeys(todayKey: string): { key: string; day: number }[] {
  const base = new Date(`${todayKey}T00:00:00Z`);
  const offset = (base.getUTCDay() + 6) % 7; // Senin = 0
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base.getTime() + (i - offset) * 86_400_000);
    return { key: d.toISOString().slice(0, 10), day: d.getUTCDate() };
  });
}

export default async function HomePage() {
  const session = await auth();
  const userId = session!.user.id;
  const now = new Date();
  const todayKey = wibDateKey(now);
  const week = weekKeys(todayKey);

  const [user, state, weekRecords] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId } }),
    getTodayState(userId, now),
    db.attendance.findMany({
      where: {
        userId,
        type: "IN",
        status: { not: "REJECTED" },
        capturedAt: {
          gte: new Date(`${week[0].key}T00:00:00+07:00`),
          lt: new Date(`${week[6].key}T23:59:59+07:00`),
        },
      },
      select: { capturedAt: true },
    }),
  ]);
  const workday = isWorkday(now, state.holidays);

  const inRec = state.records.find(
    (r) => r.type === "IN" && r.status !== "REJECTED",
  );
  const outRec = state.records.find(
    (r) => r.type === "OUT" && r.status !== "REJECTED",
  );

  const presentKeys = new Set(weekRecords.map((r) => wibDateKey(r.capturedAt)));
  const days: WeekDay[] = week.map((d) => ({
    ...d,
    present: presentKeys.has(d.key),
  }));

  let statusText: string;
  if (!inRec) {
    statusText = workday
      ? "Belum presensi hari ini"
      : "Hari ini bukan hari kerja";
  } else if (outRec) {
    statusText = "Terima kasih, presensi hari ini lengkap";
  } else if (inRec.category === "DINAS_LUAR") {
    statusText =
      inRec.status === "APPROVED"
        ? "Dinas Luar disetujui"
        : "Dinas Luar menunggu verifikasi";
  } else if (inRec.status === "LATE") {
    statusText = `Terlambat ${inRec.lateMinutes} menit`;
  } else {
    statusText = "Presensi masuk tercatat, tepat waktu";
  }

  const locations = state.locations.map((l) => ({
    id: l.id,
    name: l.name,
    latitude: l.latitude,
    longitude: l.longitude,
    radius: l.radius,
  }));
  const firstLocation = state.locations[0];

  return (
    <div className="space-y-3.5">
      <header className="flex items-center gap-3">
        <div
          aria-hidden
          className="bg-primary text-primary-foreground flex size-12 shrink-0 items-center justify-center rounded-full text-[22px] font-extrabold"
        >
          {user.name.trim().charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-base font-medium">
            {greeting(now)}
          </p>
          <h1 className="truncate text-xl leading-tight font-extrabold">
            {user.name}
          </h1>
        </div>
        {firstLocation ? (
          <p className="bg-primary-soft border-border flex max-w-[48%] shrink-0 items-center gap-1.5 rounded-[20px] border px-3 py-2 text-base font-bold">
            <MapPin className="size-[18px] shrink-0" aria-hidden />
            <span className="truncate">
              {firstLocation.name} · {firstLocation.radius} m
            </span>
          </p>
        ) : (
          <p className="text-muted-foreground shrink-0 text-base">
            Belum ada lokasi
          </p>
        )}
      </header>

      <OfflineSync userId={userId} />

      <LiveClock />

      <WeekStrip days={days} todayKey={todayKey} />

      <AttendancePanel
        userId={userId}
        nip={user.nip}
        position={user.position}
        hasIn={state.summary.hasIn}
        hasOut={state.summary.hasOut}
        isWorkday={workday}
        hasLocations={state.locations.length > 0}
        locations={locations}
        statusText={statusText}
      />

      <div className="bg-card border-border flex items-center justify-between rounded-[20px] border px-5 py-3">
        <div>
          <p className="text-muted-foreground text-base font-semibold">Masuk</p>
          <p className="text-2xl font-extrabold tabular-nums">
            {inRec ? fmtTime(inRec.capturedAt) : "--:--"}
          </p>
        </div>
        <div className="bg-border h-10 w-px" aria-hidden />
        <div>
          <p className="text-muted-foreground text-base font-semibold">
            Pulang
          </p>
          <p className="text-2xl font-extrabold tabular-nums">
            {outRec ? fmtTime(outRec.capturedAt) : "--:--"}
          </p>
        </div>
      </div>
    </div>
  );
}

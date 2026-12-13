import { CircleCheck, Clock, Info, MapPin } from "lucide-react";
import { auth } from "@/auth";
import { AttendancePanel } from "@/components/attendance-panel";
import { LiveClock } from "@/components/live-clock";
import { LocationCheck } from "@/components/location-check";
import { OfflineSync } from "@/components/offline-sync";
import { db } from "@/lib/db";
import { getTodayState } from "@/lib/attendance-service";
import { fmtTime } from "@/lib/format";
import { isWorkday, toWib } from "@/lib/work-time";

function greeting(now: Date): string {
  const h = toWib(now).getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

type Card = {
  tone: "warning" | "success" | "info" | "neutral";
  title: string;
  sub: string;
};

export default async function HomePage() {
  const session = await auth();
  const userId = session!.user.id;
  const now = new Date();
  const [user, state] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId } }),
    getTodayState(userId, now),
  ]);
  const workday = isWorkday(now, state.holidays);

  const inRec = state.records.find(
    (r) => r.type === "IN" && r.status !== "REJECTED",
  );
  const outRec = state.records.find(
    (r) => r.type === "OUT" && r.status !== "REJECTED",
  );

  let card: Card;
  if (!inRec) {
    card = workday
      ? {
          tone: "warning",
          title: "Belum presensi hari ini",
          sub: "Jam masuk 07.30, toleransi sampai 07.45 WIB.",
        }
      : {
          tone: "neutral",
          title: "Hari ini bukan hari kerja",
          sub: "Presensi dibuka kembali pada hari kerja berikutnya.",
        };
  } else if (outRec) {
    card = {
      tone: "success",
      title: "Presensi hari ini lengkap",
      sub: "Terima kasih, selamat beristirahat.",
    };
  } else if (inRec.category === "DINAS_LUAR") {
    card =
      inRec.status === "APPROVED"
        ? {
            tone: "success",
            title: "Dinas Luar disetujui",
            sub: "Hari ini dihitung hadir.",
          }
        : {
            tone: "info",
            title: "Dinas Luar menunggu verifikasi",
            sub: "Admin akan memeriksa foto dan catatan Anda.",
          };
  } else if (inRec.status === "LATE") {
    card = {
      tone: "warning",
      title: `Terlambat ${inRec.lateMinutes} menit`,
      sub: "Presensi masuk sudah tercatat. Jangan lupa absen pulang.",
    };
  } else {
    card = {
      tone: "success",
      title: "Presensi masuk tercatat",
      sub: "Tepat waktu. Jangan lupa absen pulang.",
    };
  }

  const TONE = {
    warning: { box: "bg-warning-soft", icon: "text-warning", Icon: Clock },
    success: {
      box: "bg-success-soft",
      icon: "text-success",
      Icon: CircleCheck,
    },
    info: { box: "bg-info-soft", icon: "text-info", Icon: Info },
    neutral: { box: "bg-muted", icon: "text-muted-foreground", Icon: Info },
  }[card.tone];

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <p className="text-muted-foreground text-lg">{greeting(now)},</p>
        <h1 className="text-[26px] leading-tight font-bold">{user.name}</h1>
        <p className="text-muted-foreground text-lg">{user.position}</p>
      </header>

      <OfflineSync userId={userId} />

      <section className="bg-card border-border space-y-5 rounded-3xl border p-6 shadow-sm">
        <LiveClock />
        <div className="flex flex-wrap justify-center gap-2">
          {state.locations.length === 0 && (
            <p className="text-muted-foreground text-base">
              Belum ada lokasi penugasan
            </p>
          )}
          {state.locations.map((l) => (
            <p
              key={l.id}
              className="bg-primary-soft text-success inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-base font-semibold"
            >
              <MapPin className="size-5 shrink-0" aria-hidden />
              {l.name} · area {l.radius} m
            </p>
          ))}
        </div>
      </section>

      {state.locations.length > 0 && (
        <LocationCheck
          locations={state.locations.map((l) => ({
            id: l.id,
            name: l.name,
            latitude: l.latitude,
            longitude: l.longitude,
            radius: l.radius,
          }))}
        />
      )}

      <section
        className={`space-y-4 rounded-3xl p-5 ${TONE.box}`}
        aria-label="Status presensi hari ini"
      >
        <div className="flex items-start gap-4">
          <TONE.Icon
            className={`mt-0.5 size-8 shrink-0 ${TONE.icon}`}
            aria-hidden
          />
          <div className="space-y-1">
            <p className="text-xl leading-tight font-bold">{card.title}</p>
            <p className="text-lg">{card.sub}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card/70 rounded-2xl p-3">
            <p className="text-muted-foreground text-base font-medium">Masuk</p>
            <p className="text-2xl font-bold tabular-nums">
              {inRec ? fmtTime(inRec.capturedAt) : "--:--"}
            </p>
          </div>
          <div className="bg-card/70 rounded-2xl p-3">
            <p className="text-muted-foreground text-base font-medium">
              Pulang
            </p>
            <p className="text-2xl font-bold tabular-nums">
              {outRec ? fmtTime(outRec.capturedAt) : "--:--"}
            </p>
          </div>
        </div>
      </section>

      <AttendancePanel
        userId={userId}
        nip={user.nip}
        position={user.position}
        hasIn={state.summary.hasIn}
        hasOut={state.summary.hasOut}
        isWorkday={workday}
        hasLocations={state.locations.length > 0}
        inTime={inRec ? fmtTime(inRec.capturedAt) : undefined}
        outTime={outRec ? fmtTime(outRec.capturedAt) : undefined}
      />

      <p className="text-muted-foreground pt-2 text-center text-base">
        Butuh bantuan? Hubungi admin kelurahan.
      </p>
    </div>
  );
}

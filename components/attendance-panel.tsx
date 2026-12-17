"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Camera,
  CircleCheck,
  LogOut,
  MapPin,
  TriangleAlert,
} from "lucide-react";
import { getDeviceId } from "@/lib/device-id";
import { submitAttendance } from "@/app/attendance-actions";
import { ClockInFlow } from "@/components/clock-in-flow";
import { ConfirmModal } from "@/components/confirm";
import { LocationCheck } from "@/components/location-check";
import type { MapLocation } from "@/components/presence-map";
import { getGpsFix, gpsHelpText, gpsQuality } from "@/lib/client-geo";
import { enqueueAttendance, isNetworkError } from "@/lib/offline-queue";
import { staleDeployNotice } from "@/lib/stale-deploy";
import { cn } from "@/lib/utils";

type Props = {
  userId: string;
  nip: string;
  position: string;
  hasIn: boolean;
  hasOut: boolean;
  isWorkday: boolean;
  hasLocations: boolean;
  locations: MapLocation[];
  statusText: string;
};

export function AttendancePanel({
  userId,
  nip,
  position,
  hasIn,
  hasOut,
  isWorkday,
  hasLocations,
  locations,
  statusText,
}: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "HADIR" | "DINAS_LUAR">("idle");
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();
  const [confirmOut, setConfirmOut] = useState(false);
  const [showMap, setShowMap] = useState(false);

  function finish(r: { ok: boolean; message: string }) {
    setNotice(r);
    setMode("idle");
    router.refresh();
  }

  function clockOut() {
    setNotice(null);
    startTransition(async () => {
      let fix;
      try {
        fix = await getGpsFix();
      } catch (e) {
        setNotice({ ok: false, message: (e as Error).message });
        return;
      }
      if (gpsQuality(fix.accuracy) !== "GOOD") {
        setNotice({ ok: false, message: gpsHelpText(fix.accuracy) });
        return;
      }
      const payload = {
        type: "OUT" as const,
        category: "HADIR" as const,
        latitude: fix.latitude,
        longitude: fix.longitude,
        accuracy: fix.accuracy,
        photoUrl: null,
        notes: null,
        capturedAt: new Date().toISOString(),
        idempotencyKey: crypto.randomUUID(),
        deviceId: getDeviceId(),
      };
      try {
        finish(await submitAttendance({ ...payload, isOfflineSync: false }));
      } catch (e) {
        if (isNetworkError(e)) {
          await enqueueAttendance(userId, payload);
          finish({
            ok: true,
            message:
              "Tidak ada koneksi. Presensi pulang tersimpan di HP dan akan dikirim otomatis saat sinyal kembali.",
          });
        } else {
          setNotice({
            ok: false,
            message: staleDeployNotice(e) ?? (e as Error).message,
          });
        }
      }
    });
  }

  if (mode !== "idle") {
    return (
      <div className="bg-card border-border rounded-3xl border p-5">
        <ClockInFlow
          userId={userId}
          nip={nip}
          position={position}
          category={mode}
          onDone={finish}
          onCancel={() => setMode("idle")}
        />
      </div>
    );
  }

  // Tombol bulat besar: Absen Masuk -> Absen Pulang -> Selesai.
  const hero = hasOut
    ? {
        Icon: CircleCheck,
        title: "Selesai",
        hint: "Sampai besok",
        disabled: true,
        onClick: undefined,
      }
    : hasIn
      ? {
          Icon: LogOut,
          title: "Absen Pulang",
          hint: "Tanpa foto",
          disabled: !isWorkday,
          onClick: () => setConfirmOut(true),
        }
      : {
          Icon: Camera,
          title: "Absen Masuk",
          hint: "Selfie + lokasi",
          disabled: !isWorkday || !hasLocations,
          onClick: () => {
            setNotice(null);
            setMode("HADIR");
          },
        };
  const HeroIcon = hero.Icon;
  const heroDisabled = hero.disabled || pending;

  const secondary =
    "border-border-strong bg-card text-foreground flex flex-1 items-center justify-center gap-2 rounded-[28px] border-2 py-[15px] text-[17px] font-bold transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="space-y-3.5">
      {!hasLocations && (
        <div
          role="alert"
          className="bg-danger-soft text-danger flex gap-3 rounded-2xl p-4 text-lg"
        >
          <TriangleAlert className="mt-0.5 size-6 shrink-0" aria-hidden />
          Anda belum memiliki lokasi penugasan. Hubungi admin kelurahan.
        </div>
      )}

      <div className="flex flex-col items-center gap-2">
        <div className="bg-primary-soft border-border flex size-[208px] items-center justify-center rounded-full border-2">
          <button
            type="button"
            disabled={heroDisabled}
            onClick={hero.onClick}
            className={cn(
              "flex size-[172px] flex-col items-center justify-center gap-2 rounded-full transition active:scale-[0.98]",
              heroDisabled
                ? "bg-muted-foreground/60 text-primary-foreground cursor-not-allowed"
                : "bg-primary text-primary-foreground",
            )}
          >
            <HeroIcon className="size-11" aria-hidden />
            <span className="text-2xl font-extrabold">
              {pending ? "Memproses..." : hero.title}
            </span>
            <span className="text-base font-medium">{hero.hint}</span>
          </button>
        </div>
        <p className="text-muted-foreground text-center text-base font-semibold">
          {statusText}
        </p>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          className={secondary}
          aria-expanded={showMap}
          disabled={!hasLocations}
          onClick={() => setShowMap((v) => !v)}
        >
          <MapPin className="size-[22px]" aria-hidden />
          Cek lokasi
        </button>
        <button
          type="button"
          className={secondary}
          disabled={hasIn || !isWorkday || pending}
          onClick={() => {
            setNotice(null);
            setMode("DINAS_LUAR");
          }}
        >
          <Briefcase className="size-[22px]" aria-hidden />
          Dinas Luar
        </button>
      </div>

      {showMap && hasLocations && <LocationCheck locations={locations} />}

      <ConfirmModal
        open={confirmOut}
        title="Absen pulang sekarang?"
        message="Presensi pulang dicatat dengan lokasi Anda saat ini dan tidak dapat diubah atau diulang."
        confirmLabel="Ya, absen pulang"
        destructive={false}
        onCancel={() => setConfirmOut(false)}
        onConfirm={() => {
          setConfirmOut(false);
          clockOut();
        }}
      />
      {notice && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-2xl p-4 text-lg ${
            notice.ok
              ? "bg-success-soft text-success"
              : "bg-danger-soft text-danger"
          }`}
        >
          {notice.ok ? (
            <CircleCheck className="mt-0.5 size-6 shrink-0" aria-hidden />
          ) : (
            <TriangleAlert className="mt-0.5 size-6 shrink-0" aria-hidden />
          )}
          <p className="whitespace-pre-line">{notice.message}</p>
        </div>
      )}
    </div>
  );
}

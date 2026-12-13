"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { getDeviceId } from "@/lib/device-id";
import { submitAttendance } from "@/app/attendance-actions";
import { AbsenButton } from "@/components/absen-button";
import { ClockInFlow } from "@/components/clock-in-flow";
import { ConfirmModal } from "@/components/confirm";
import { getGpsFix } from "@/lib/client-geo";
import { enqueueAttendance, isNetworkError } from "@/lib/offline-queue";

type Props = {
  userId: string;
  nip: string;
  position: string;
  hasIn: boolean;
  hasOut: boolean;
  isWorkday: boolean;
  hasLocations: boolean;
  inTime?: string;
  outTime?: string;
};

export function AttendancePanel({
  userId,
  nip,
  position,
  hasIn,
  hasOut,
  isWorkday,
  hasLocations,
  inTime,
  outTime,
}: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "HADIR" | "DINAS_LUAR">("idle");
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();
  const [confirmOut, setConfirmOut] = useState(false);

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
          setNotice({ ok: false, message: (e as Error).message });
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

  const masukHint = !isWorkday
    ? "Hari ini bukan hari kerja"
    : hasIn
      ? `Sudah absen masuk pukul ${inTime ?? "--:--"}`
      : "Foto selfie dan lokasi";
  const pulangHint = hasOut
    ? `Sudah absen pulang pukul ${outTime ?? "--:--"}`
    : !hasIn
      ? "Aktif setelah Anda absen masuk"
      : "Cukup satu ketukan, tanpa foto";

  return (
    <div className="space-y-3">
      {!hasLocations && (
        <div
          role="alert"
          className="bg-danger-soft text-danger flex gap-3 rounded-2xl p-4 text-lg"
        >
          <TriangleAlert className="mt-0.5 size-6 shrink-0" aria-hidden />
          Anda belum memiliki lokasi penugasan. Hubungi admin kelurahan.
        </div>
      )}
      <AbsenButton
        tone="masuk"
        title="Absen Masuk"
        hint={masukHint}
        disabled={hasIn || !isWorkday || !hasLocations}
        busy={pending}
        onClick={() => {
          setNotice(null);
          setMode("HADIR");
        }}
      />
      <AbsenButton
        tone="pulang"
        title="Absen Pulang"
        hint={pulangHint}
        disabled={!hasIn || hasOut || !isWorkday}
        busy={pending}
        onClick={() => setConfirmOut(true)}
      />
      <AbsenButton
        tone="dinas"
        title="Dinas Luar"
        hint={
          hasIn ? "Tidak tersedia setelah absen masuk" : "Tugas di luar kantor"
        }
        disabled={hasIn || !isWorkday}
        busy={pending}
        onClick={() => {
          setNotice(null);
          setMode("DINAS_LUAR");
        }}
      />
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
          {notice.message}
        </div>
      )}
    </div>
  );
}

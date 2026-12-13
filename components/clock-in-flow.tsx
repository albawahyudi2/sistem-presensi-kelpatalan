"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getDeviceId } from "@/lib/device-id";
import { submitAttendance } from "@/app/attendance-actions";
import { Camera, MapPin, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getGpsFix, type GpsFix } from "@/lib/client-geo";
import { detectFaces, hasFace, loadFaceDetector } from "@/lib/face-detector";
import { judgeFace, VERDICT_HINT } from "@/lib/face-frame";
import { laplacianVariance, SHARPNESS_WIDTH, toGray } from "@/lib/sharpness";
import type { FaceDetector } from "@mediapipe/tasks-vision";
import { uploadToCloudinary } from "@/lib/client-upload";
import { enqueueAttendance, isNetworkError } from "@/lib/offline-queue";

type Step = "locating" | "camera" | "preview" | "sending";
type Props = {
  userId: string;
  nip: string;
  position: string;
  category: "HADIR" | "DINAS_LUAR";
  onDone: (message: { ok: boolean; message: string }) => void;
  onCancel: () => void;
};

const TZ = "Asia/Jakarta";

// Ketajaman diukur pada foto hasil kompresi akhir (yang dilihat admin). Kalibrasi pada
// foto asli: tajam 135-180, blur sedang ±45, foto gerak yang lolos sebelumnya ±16.
// Setelah MAX_BLUR_RETRIES penolakan berturut-turut foto diterima, agar HP dengan
// kamera lemah tidak buntu.
const MIN_SHARPNESS = 50;
const MAX_BLUR_RETRIES = 2;

async function measureSharpness(blob: Blob): Promise<number> {
  try {
    const bmp = await createImageBitmap(blob);
    const sh = Math.floor(bmp.height * 0.7); // bagian bawah tertutup stempel
    const w = SHARPNESS_WIDTH;
    const h = Math.max(3, Math.round((w * sh) / bmp.width));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const cx = c.getContext("2d", { willReadFrequently: true });
    if (!cx) return Infinity;
    cx.drawImage(bmp, 0, 0, bmp.width, sh, 0, 0, w, h);
    bmp.close();
    return laplacianVariance(toGray(cx.getImageData(0, 0, w, h).data), w, h);
  } catch {
    return Infinity; // tidak dapat diukur: jangan menghalangi pegawai
  }
}

function isSlowNetwork(): boolean {
  const c = (
    navigator as unknown as {
      connection?: { effectiveType?: string; saveData?: boolean };
    }
  ).connection;
  return (
    Boolean(c?.saveData) ||
    ["slow-2g", "2g", "3g"].includes(c?.effectiveType ?? "")
  );
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function buildPhoto(
  video: HTMLVideoElement,
  nip: string,
  position: string,
  fix: GpsFix,
  mirror: boolean,
): Promise<{ blob: Blob; sharpness: number }> {
  const slow = isSlowNetwork();
  const maxSide = slow ? 640 : 960;
  const scale = Math.min(
    1,
    maxSide / Math.max(video.videoWidth, video.videoHeight),
  );
  const w = Math.round(video.videoWidth * scale);
  const h = Math.round(video.videoHeight * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Gagal memproses foto.");
  if (mirror) {
    // Selfie depan: hasil foto sama persis dengan yang terlihat di layar kamera.
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0); // stempel teks tetap terbaca normal

  const now = new Date();
  const stamp = new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    dateStyle: "short",
    timeStyle: "medium",
    hour12: false,
  }).format(now);
  const hash = (
    await sha256Hex(
      `${nip}|${fix.latitude}|${fix.longitude}|${now.toISOString()}`,
    )
  ).slice(0, 12);
  const lines = [
    `${stamp} WIB`,
    `${fix.latitude.toFixed(6)}, ${fix.longitude.toFixed(6)}`,
    `NIP ${nip} · ${hash}`,
    position,
  ];

  const fontSize = Math.max(12, Math.round(w / 28));
  const pad = Math.round(fontSize * 0.6);
  const boxH = lines.length * (fontSize + 4) + pad * 2;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, h - boxH, w, boxH);
  ctx.fillStyle = "#fff";
  ctx.font = `${fontSize}px sans-serif`;
  ctx.textBaseline = "top";
  lines.forEach((line, i) =>
    ctx.fillText(line, pad, h - boxH + pad + i * (fontSize + 4)),
  );

  const quality = slow ? 0.5 : 0.8;
  const toBlob = (type: string) =>
    new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality));
  const webp = await toBlob("image/webp");
  if (webp && webp.type === "image/webp")
    return { blob: webp, sharpness: await measureSharpness(webp) };
  const jpeg = await toBlob("image/jpeg");
  if (!jpeg) throw new Error("Gagal memproses foto.");
  return { blob: jpeg, sharpness: await measureSharpness(jpeg) };
}

export function ClockInFlow({
  userId,
  nip,
  position,
  category,
  onDone,
  onCancel,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [step, setStep] = useState<Step>("locating");
  const [fix, setFix] = useState<GpsFix | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [blob, setBlob] = useState<Blob | null>(null);
  const detectorRef = useRef<FaceDetector | null>(null);
  const [faceState, setFaceState] = useState<
    "loading" | "ready" | "unavailable"
  >(category === "HADIR" ? "loading" : "unavailable");
  const [faceHint, setFaceHint] = useState<string | null>(null);
  const [faceOk, setFaceOk] = useState(false);
  const [checking, setChecking] = useState(false);
  const blurStrikes = useRef(0);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function startCamera() {
    setError(null);
    stopCamera(); // mencegah dua aliran kamera bertumpuk (play() terputus -> AbortError)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: category === "HADIR" ? "user" : "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setStep("camera");
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setError(
        "Kamera tidak dapat dibuka. Izinkan akses kamera lalu coba lagi.",
      );
    }
  }

  async function acquire() {
    try {
      setFix(await getGpsFix());
      await startCamera();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function retryLocate() {
    setError(null);
    setStep("locating");
    void acquire();
  }

  useEffect(() => {
    // GPS dan kamera adalah sistem eksternal; akuisisi dimulai saat komponen tampil.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void acquire();
    return stopCamera;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Deteksi wajah dimuat di latar belakang selama GPS dicari. Bila gagal dimuat,
  // pegawai tetap bisa memotret dengan tombol manual.
  useEffect(() => {
    if (category !== "HADIR") return;
    let alive = true;
    loadFaceDetector()
      .then((d) => {
        if (!alive) return;
        detectorRef.current = d;
        setFaceState("ready");
      })
      .catch(() => alive && setFaceState("unavailable"));
    return () => {
      alive = false;
    };
  }, [category]);

  // Petunjuk saja: deteksi wajah tidak pernah menahan atau mengambil foto.
  // Tombol "Ambil Foto" selalu bisa ditekan (HP lama / kamera kurang bagus).
  useEffect(() => {
    const detector = detectorRef.current;
    if (step !== "camera" || faceState !== "ready" || !detector) return;
    let failures = 0;
    const timer = setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;
      try {
        const verdict = judgeFace(
          detectFaces(detector, video),
          video.videoWidth,
          video.videoHeight,
        );
        failures = 0;
        setFaceHint(VERDICT_HINT[verdict]);
        setFaceOk(verdict === "OK");
      } catch {
        // Satu bingkai gagal (mis. bingkai kosong saat kamera baru menyala) wajar;
        // menyerah hanya bila gagal berturut-turut.
        if (++failures >= 8) setFaceState("unavailable");
      }
    }, 300);
    return () => clearInterval(timer);
  }, [step, faceState]);

  const previewUrl = useMemo(
    () => (blob ? URL.createObjectURL(blob) : null),
    [blob],
  );
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Foto Absen Masuk wajib memuat wajah. Bila pemeriksa wajah tidak dapat dimuat
  // (jaringan/HP tidak mendukung), pemeriksaan dilewati agar pegawai tidak terhalang.
  async function faceMissing(video: HTMLVideoElement): Promise<boolean> {
    if (category !== "HADIR" || faceState === "unavailable") return false;
    const detector =
      detectorRef.current ??
      (await Promise.race([
        loadFaceDetector(),
        new Promise<null>((r) => setTimeout(() => r(null), 8000)),
      ]).catch(() => null));
    if (!detector) return false;
    try {
      return !(await hasFace(detector, video));
    } catch {
      return false;
    }
  }

  async function capture() {
    if (!videoRef.current || !fix || checking) return;
    setError(null);
    setChecking(true);
    try {
      if (await faceMissing(videoRef.current)) {
        setError(
          "Wajah tidak terlihat pada kamera. Hadapkan wajah ke kamera dengan cahaya yang cukup, lalu tekan Ambil Foto lagi.",
        );
        return;
      }
      const photo = await buildPhoto(
        videoRef.current,
        nip,
        position,
        fix,
        category === "HADIR",
      );
      if (
        photo.sharpness < MIN_SHARPNESS &&
        blurStrikes.current < MAX_BLUR_RETRIES
      ) {
        blurStrikes.current += 1;
        setError(
          "Foto terlalu buram. Tahan HP dengan dua tangan agar tidak bergetar, pastikan cahaya cukup, lalu tekan Ambil Foto lagi.",
        );
        return;
      }
      blurStrikes.current = 0;
      setBlob(photo.blob);
      stopCamera();
      setStep("preview");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  }

  async function retake() {
    setBlob(null);
    setFaceHint(null);
    setFaceOk(false);
    await startCamera();
  }

  async function send() {
    if (!blob || !fix) return;
    if (category === "DINAS_LUAR" && !notes.trim()) {
      setError("Catatan tugas wajib diisi.");
      return;
    }
    setError(null);
    setStep("sending");
    const payload = {
      type: "IN" as const,
      category,
      latitude: fix.latitude,
      longitude: fix.longitude,
      accuracy: fix.accuracy,
      notes: category === "DINAS_LUAR" ? notes.trim() : null,
      capturedAt: new Date().toISOString(),
      idempotencyKey: crypto.randomUUID(),
      deviceId: getDeviceId(),
    };
    try {
      const photoUrl = await uploadToCloudinary(blob);
      onDone(
        await submitAttendance({ ...payload, photoUrl, isOfflineSync: false }),
      );
    } catch (e) {
      if (isNetworkError(e)) {
        await enqueueAttendance(userId, { ...payload, photoUrl: null }, blob);
        onDone({
          ok: true,
          message:
            "Tidak ada koneksi. Presensi tersimpan di perangkat dan akan dikirim otomatis saat online.",
        });
        return;
      }
      setError((e as Error).message);
      setStep("preview");
    }
  }

  const title = category === "HADIR" ? "Absen Masuk" : "Dinas Luar";
  const stepNo = step === "locating" ? 1 : step === "camera" ? 2 : 3;
  const stepLabel =
    step === "locating"
      ? "Mencari lokasi"
      : step === "camera"
        ? "Ambil foto"
        : "Periksa foto";

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-primary text-base font-semibold">
            Langkah {stepNo} dari 3
          </p>
          <h2 className="text-2xl leading-tight font-bold">
            {title}: {stepLabel}
          </h2>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={step === "sending"}
        >
          Batal
        </Button>
      </div>

      <div className="flex gap-2" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={`h-2 flex-1 rounded-full ${n <= stepNo ? "bg-primary" : "bg-border"}`}
          />
        ))}
      </div>

      {step === "locating" && !error && (
        <div className="flex flex-col items-center gap-4 py-8 text-center">
          <span className="bg-primary-soft text-primary flex size-24 animate-pulse items-center justify-center rounded-full">
            <MapPin className="size-12" aria-hidden />
          </span>
          <p className="text-xl font-semibold">Mencari lokasi Anda...</p>
          <p className="text-muted-foreground text-lg">
            Pastikan GPS aktif dan izinkan akses lokasi bila diminta.
          </p>
        </div>
      )}

      {step === "camera" && (
        <div className="space-y-4">
          {fix && (
            <p className="bg-success-soft text-success inline-flex items-center gap-2 rounded-full px-4 py-2 text-base font-semibold">
              <MapPin className="size-5" aria-hidden />
              Lokasi didapat · akurasi ±{Math.round(fix.accuracy)} m
            </p>
          )}
          <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-3xl bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${category === "HADIR" ? "-scale-x-100" : ""}`}
            />
            {category === "HADIR" && (
              <div className="pointer-events-none absolute inset-x-[12%] inset-y-[8%] rounded-[50%] border-4 border-white/85" />
            )}
          </div>
          <p
            aria-live="polite"
            className="text-muted-foreground text-center text-lg"
          >
            {category !== "HADIR"
              ? "Foto kegiatan dinas luar Anda."
              : faceState === "ready"
                ? (faceHint ??
                  "Posisikan wajah di dalam bingkai, lalu tekan Ambil Foto.")
                : "Posisikan wajah di dalam bingkai, lalu tekan Ambil Foto."}
          </p>
          <Button
            size="lg"
            className={`w-full ${faceOk ? "ring-success ring-4 ring-offset-2" : ""}`}
            onClick={capture}
            disabled={checking}
          >
            <Camera className="size-6" aria-hidden />
            {checking ? "Memeriksa wajah..." : "Ambil Foto"}
          </Button>
        </div>
      )}

      {(step === "preview" || step === "sending") && previewUrl && (
        <div className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Pratinjau foto presensi"
            className="mx-auto w-full max-w-sm rounded-3xl"
          />
          {blob && (
            <p className="text-muted-foreground text-center text-base">
              Ukuran foto {(blob.size / 1024).toFixed(0)} KB
            </p>
          )}
          {category === "DINAS_LUAR" && (
            <label className="block space-y-2">
              <span className="text-lg font-semibold">
                Catatan tugas (wajib)
              </span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Rapat koordinasi di kantor kecamatan"
                rows={3}
                maxLength={500}
                className="border-input bg-card w-full rounded-xl border-2 p-3 text-lg"
              />
              <span className="text-muted-foreground block text-base">
                Perlu persetujuan admin sebelum dihitung hadir.
              </span>
            </label>
          )}
          <div className="space-y-3">
            <Button
              size="lg"
              className="w-full"
              onClick={send}
              disabled={step === "sending"}
            >
              {step === "sending" ? "Mengirim..." : "Kirim Presensi"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full"
              onClick={retake}
              disabled={step === "sending"}
            >
              Ulangi Foto
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="bg-danger-soft text-danger flex items-start gap-3 rounded-2xl p-4 text-lg"
        >
          <TriangleAlert className="mt-0.5 size-6 shrink-0" aria-hidden />
          <div className="space-y-3">
            <p>{error}</p>
            {step === "locating" && (
              <Button variant="outline" onClick={retryLocate}>
                Coba lagi
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

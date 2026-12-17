import { db } from "@/lib/db";
import {
  effectiveTime,
  evaluateAttendance,
  summarizeToday,
  type AttCategory,
  type AttStatus,
  type AttType,
  type RuleCode,
} from "@/lib/attendance-rules";
import {
  checkImpossibleTravel,
  FLAG_ACCURACY_PERFECT,
  FLAG_NO_FACE,
  FLAG_OFFLINE_DELAYED,
  OFFLINE_DELAY_FLAG_MS,
  isTooPerfectAccuracy,
} from "@/lib/anti-fraud";
import {
  PHOTO_MAX_AGE_MS,
  checkPhotoProof,
  cloudinaryEnv,
  inspectPhoto,
  isTrustedPhotoUrl,
} from "@/lib/cloudinary";
import type { PhotoInspection } from "@/lib/cloudinary";
import { decidePhotoTrust } from "@/lib/photo-trust";
import { wibDateKey } from "@/lib/work-time";

export type AttendanceInput = {
  type: AttType;
  category: AttCategory;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  photoUrl: string | null;
  notes: string | null;
  capturedAt: Date;
  isOfflineSync: boolean;
  idempotencyKey: string;
  deviceSignature: string;
  deviceId?: string | null;
};

export type AttendanceResult =
  | {
      ok: true;
      duplicate: boolean;
      status: AttStatus;
      lateMinutes: number;
      type: AttType;
      recordedAt: Date;
      rejected?: boolean;
    }
  | {
      ok: false;
      code:
        | RuleCode
        | "USER_INACTIVE"
        | "PHOTO_UNTRUSTED"
        | "KEY_CONFLICT"
        | "ON_LEAVE";
      message: string;
    };

const REJECTABLE_OFFLINE: RuleCode[] = [
  "OUTSIDE_RADIUS",
  "POOR_ACCURACY",
  "SUSPECT_ACCURACY",
  "IMPOSSIBLE_TRAVEL",
  "STALE_CAPTURE",
  "FUTURE_CAPTURE",
  "NON_WORKDAY",
  "OUTSIDE_HOURS",
];

export function dayRange(date: Date): { start: Date; end: Date } {
  const start = new Date(`${wibDateKey(date)}T00:00:00+07:00`);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export async function getAssignedLocations(userId: string) {
  const rows = await db.userLocation.findMany({
    where: { userId },
    include: { location: true },
  });
  return rows.map((r) => r.location);
}

export async function getTodayRecords(userId: string, date: Date) {
  const { start, end } = dayRange(date);
  return db.attendance.findMany({
    where: { userId, capturedAt: { gte: start, lt: end } },
    orderBy: { capturedAt: "asc" },
  });
}

export async function getTodayState(userId: string, now = new Date()) {
  const [locations, records, holidays] = await Promise.all([
    getAssignedLocations(userId),
    getTodayRecords(userId, now),
    db.holiday.findMany(),
  ]);
  return {
    locations,
    records,
    holidays,
    summary: summarizeToday(records),
  };
}

export async function recordAttendance(
  userId: string,
  input: AttendanceInput,
  now = new Date(),
): Promise<AttendanceResult> {
  const existing = await db.attendance.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
  });
  if (existing && existing.userId !== userId) {
    // Kunci idempotensi milik pegawai lain: jangan bocorkan atau menimpa catatannya.
    return {
      ok: false,
      code: "KEY_CONFLICT",
      message: "Permintaan tidak valid. Muat ulang halaman lalu coba lagi.",
    };
  }
  if (existing) {
    return {
      ok: true,
      duplicate: true,
      status: existing.status,
      lateMinutes: existing.lateMinutes,
      type: existing.type,
      recordedAt: existing.capturedAt,
    };
  }

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) {
    return { ok: false, code: "USER_INACTIVE", message: "Akun tidak aktif." };
  }

  const { cloudName, apiSecret: secret } = cloudinaryEnv();
  let photoInfo: PhotoInspection = null;
  const photoMessage =
    "Foto tidak valid atau sudah kedaluwarsa. Ulangi pengambilan foto.";
  if (input.photoUrl) {
    const owned = isTrustedPhotoUrl(input.photoUrl, userId, cloudName);
    photoInfo = owned ? await inspectPhoto(input.photoUrl) : null;
    const verdict = decidePhotoTrust({
      owned,
      info: photoInfo,
      urlProof: checkPhotoProof(input.photoUrl, secret, now),
      now,
      maxAgeMs: PHOTO_MAX_AGE_MS,
    });
    const trusted = verdict === "OK";
    if (!trusted) {
      // Alasan penolakan dicatat di log server (tanpa rahasia) untuk diagnosis deploy.
      console.warn(`[presensi] foto ditolak: ${verdict}`);
    }
    // Satu foto hanya boleh dipakai satu presensi (cegah pemakaian ulang foto lama).
    const reused =
      trusted &&
      Boolean(
        await db.attendance.findFirst({
          where: { photoUrl: input.photoUrl },
          select: { id: true },
        }),
      );
    if (!trusted || reused) {
      return { ok: false, code: "PHOTO_UNTRUSTED", message: photoMessage };
    }
  }

  const when = effectiveTime({
    now,
    capturedAt: input.capturedAt,
    isOfflineSync: input.isOfflineSync,
  });
  const [locations, records, holidays] = await Promise.all([
    getAssignedLocations(userId),
    getTodayRecords(userId, when),
    db.holiday.findMany(),
  ]);

  if (input.type === "IN") {
    // Izin/sakit pada hari itu tidak boleh bertabrakan dengan presensi masuk.
    const leave = await db.leave.findUnique({
      where: {
        userId_date: {
          userId,
          date: new Date(`${wibDateKey(when)}T00:00:00Z`),
        },
      },
    });
    if (leave) {
      return {
        ok: false,
        code: "ON_LEAVE",
        message: `Hari ini Anda tercatat ${leave.kind === "SAKIT" ? "sakit" : "izin"}. Hubungi admin kelurahan bila ini keliru.`,
      };
    }
  }

  let result = evaluateAttendance({
    type: input.type,
    category: input.category,
    now,
    capturedAt: input.capturedAt,
    isOfflineSync: input.isOfflineSync,
    point: { latitude: input.latitude, longitude: input.longitude },
    accuracy: input.accuracy,
    locations,
    photoUrl: input.photoUrl,
    notes: input.notes,
    holidays,
    today: summarizeToday(records),
  });

  // Lapisan anti-fraud yang membutuhkan riwayat: Impossible Travel (menolak) dan
  // Coordinate Freeze (hanya menandai untuk audit admin).
  const flags: string[] = [];
  if (result.ok) {
    const [before, after] = await Promise.all([
      db.attendance.findFirst({
        where: {
          userId,
          status: { not: "REJECTED" },
          capturedAt: { lte: when },
        },
        orderBy: { capturedAt: "desc" },
      }),
      db.attendance.findFirst({
        where: {
          userId,
          status: { not: "REJECTED" },
          capturedAt: { gt: when },
        },
        orderBy: { capturedAt: "asc" },
      }),
    ]);
    const here = {
      latitude: input.latitude,
      longitude: input.longitude,
      at: when,
    };
    for (const neighbour of [before, after]) {
      if (!neighbour) continue;
      const travel = checkImpossibleTravel(
        {
          latitude: neighbour.latitude,
          longitude: neighbour.longitude,
          at: neighbour.capturedAt,
        },
        here,
      );
      if (!travel.ok) {
        const km = (travel.distanceMeters / 1000).toFixed(1);
        const minutes = Math.max(
          1,
          Math.round(
            Math.abs(when.getTime() - neighbour.capturedAt.getTime()) / 60_000,
          ),
        );
        result = {
          ok: false,
          code: "IMPOSSIBLE_TRAVEL",
          message: `Lokasi Anda berpindah ±${km} km hanya dalam ${minutes} menit dari presensi sebelumnya, tidak wajar untuk perjalanan darat. Presensi ditolak. Bila ini keliru, tunggu sebentar lalu coba lagi atau hubungi admin.`,
        };
        break;
      }
    }
    if (isTooPerfectAccuracy(input.accuracy)) flags.push(FLAG_ACCURACY_PERFECT);
    // Pemeriksaan klien bisa dilewati; server memeriksa ulang bahwa foto memuat wajah.
    // Hanya menandai (tidak menolak) agar kamera lemah tidak mengunci pegawai.
    if (input.type === "IN" && input.category === "HADIR" && input.photoUrl) {
      // Hasil deteksi wajah ikut dari pemeriksaan foto di atas (tanpa panggilan baru).
      if (photoInfo?.hasFace === false) {
        flags.push(FLAG_NO_FACE);
      }
    }
    // Jam HP tidak dapat diverifikasi saat offline: tandai kiriman yang tertunda lama.
    if (
      input.isOfflineSync &&
      now.getTime() - input.capturedAt.getTime() > OFFLINE_DELAY_FLAG_MS
    ) {
      flags.push(FLAG_OFFLINE_DELAYED);
    }
  }

  const base = {
    userId,
    deviceId: input.deviceId?.slice(0, 64) || null,
    flags,
    type: input.type,
    latitude: input.latitude,
    longitude: input.longitude,
    gpsAccuracy: input.accuracy,
    photoUrl: input.photoUrl,
    deviceSignature: input.deviceSignature,
    notes: input.notes?.trim() || null,
    isOfflineSync: input.isOfflineSync,
    capturedAt: when,
    idempotencyKey: input.idempotencyKey,
  };

  try {
    if (!result.ok) {
      if (input.isOfflineSync && REJECTABLE_OFFLINE.includes(result.code)) {
        await db.attendance.create({
          data: {
            ...base,
            category: input.category,
            status: "REJECTED",
            decisionNote: result.message,
          },
        });
        return {
          ok: true,
          duplicate: false,
          status: "REJECTED",
          lateMinutes: 0,
          type: input.type,
          recordedAt: when,
          rejected: true,
        };
      }
      return { ok: false, code: result.code, message: result.message };
    }

    await db.attendance.create({
      data: {
        ...base,
        category: result.category,
        status: result.status,
        lateMinutes: result.lateMinutes,
        locationId: result.locationId,
        distanceMeters: result.distanceMeters,
      },
    });
    return {
      ok: true,
      duplicate: false,
      status: result.status,
      lateMinutes: result.lateMinutes,
      type: input.type,
      recordedAt: when,
    };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return {
        ok: true,
        duplicate: true,
        status: "ON_TIME",
        lateMinutes: 0,
        type: input.type,
        recordedAt: when,
      };
    }
    throw e;
  }
}

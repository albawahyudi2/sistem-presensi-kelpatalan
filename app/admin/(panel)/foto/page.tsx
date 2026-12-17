import { PageTitle, btn, field } from "@/components/admin-ui";
import { dayRange } from "@/lib/attendance-service";
import { EmptyState } from "@/components/admin-ui";
import {
  FLAG_LABEL,
  multiDeviceUsers,
  sharedDeviceKeys,
} from "@/lib/anti-fraud";
import { db } from "@/lib/db";
import { fmtTime, STATUS_LABEL } from "@/lib/format";
import { wibDateKey } from "@/lib/work-time";

// Selang antara waktu dicatat (jam HP) dan waktu diterima server.
function delayText(received: Date, captured: Date): string {
  const min = Math.max(
    0,
    Math.round((received.getTime() - captured.getTime()) / 60000),
  );
  if (min < 60) return `${min} menit kemudian`;
  return `${Math.floor(min / 60)} jam ${min % 60} menit kemudian`;
}

export default async function FotoPage({
  searchParams,
}: {
  searchParams: Promise<{ tanggal?: string }>;
}) {
  const { tanggal } = await searchParams;
  const key =
    tanggal && /^\d{4}-\d{2}-\d{2}$/.test(tanggal)
      ? tanggal
      : wibDateKey(new Date());
  const { start, end } = dayRange(new Date(`${key}T12:00:00+07:00`));

  const day = await db.attendance.findMany({
    where: { capturedAt: { gte: start, lt: end }, status: { not: "REJECTED" } },
    orderBy: { capturedAt: "asc" },
    include: { user: true, location: true },
  });

  // Satu akun di banyak perangkat dinilai dalam 7 hari terakhir (termasuk hari ini).
  const weekStart = new Date(start.getTime() - 6 * 24 * 60 * 60 * 1000);
  const week = await db.attendance.findMany({
    where: {
      capturedAt: { gte: weekStart, lt: end },
      status: { not: "REJECTED" },
      deviceId: { not: null },
    },
    select: { userId: true, deviceId: true },
  });
  const multiDevice = multiDeviceUsers(week);

  // Login yang berhasil juga dihitung: akun yang dibuka di beberapa HP tetap
  // terdeteksi walaupun presensinya hanya dikirim dari satu perangkat.
  const logins = await db.loginAttempt.findMany({
    where: {
      kind: "PEGAWAI",
      success: true,
      createdAt: { gte: weekStart, lt: end },
    },
    select: { identifier: true, deviceSignature: true },
  });
  const multiLogin = multiDeviceUsers(
    logins.map((l) => ({ userId: l.identifier, deviceId: l.deviceSignature })),
  );
  const deviceCount = (a: (typeof day)[number]) =>
    Math.max(
      multiDevice.get(a.userId) ?? 0,
      multiLogin.get(a.user.nip) ?? 0,
    );

  const sharedDevices = sharedDeviceKeys(day);
  const isShared = (a: { deviceId: string | null }) =>
    a.deviceId != null && sharedDevices.has(a.deviceId);
  const notes = (a: (typeof day)[number]) => [
    ...(isShared(a) ? ["Perangkat dipakai bersama"] : []),
    ...(deviceCount(a) > 1
      ? [`Akun dipakai di ${deviceCount(a)} perangkat (7 hari)`]
      : []),
    ...a.flags.map((f) => FLAG_LABEL[f] ?? f),
  ];
  const flagged = day.filter((a) => notes(a).length > 0);
  const photos = day.filter((a) => a.type === "IN" && a.photoUrl);

  return (
    <>
      <PageTitle
        title="Audit Foto"
        subtitle="Foto presensi masuk dengan potongan wajah otomatis. Klik foto untuk versi penuh."
      />
      <form className="mb-6 flex items-center gap-2">
        <input
          type="date"
          name="tanggal"
          defaultValue={key}
          className={`${field} max-w-48`}
        />
        <button className={btn}>Tampilkan</button>
      </form>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {photos.map((a) => (
          <figure key={a.id} className="space-y-2 rounded-xl border p-2">
            <a
              href={`/api/admin/foto/${a.id}?v=full`}
              target="_blank"
              rel="noreferrer"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/admin/foto/${a.id}?v=thumb`}
                alt={`Foto ${a.user.name}`}
                width={240}
                height={240}
                loading="lazy"
                className="aspect-square w-full rounded-lg object-cover"
              />
            </a>
            <figcaption className="space-y-1 text-xs">
              <p className="text-sm font-medium">{a.user.name}</p>
              <p className="text-muted-foreground">
                {fmtTime(a.capturedAt)} WIB · {STATUS_LABEL[a.status]}
                {a.status === "LATE" ? ` ${a.lateMinutes} mnt` : ""}
              </p>
              <p className="text-muted-foreground">
                {a.location?.name ?? "Dinas Luar"}
                {a.distanceMeters != null
                  ? ` · ${Math.round(a.distanceMeters)} m`
                  : ""}
              </p>
              <div className="flex flex-wrap gap-1">
                {notes(a).map((n) => (
                  <span
                    key={n}
                    className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900"
                  >
                    {n}
                  </span>
                ))}
                {a.isOfflineSync && (
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-sky-900">
                    Offline · dikirim {delayText(a.createdAt, a.capturedAt)}
                  </span>
                )}
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
      {flagged.length > 0 && (
        <section className="mt-8 space-y-3">
          <h2 className="text-lg font-semibold">Catatan keamanan hari ini</h2>
          <p className="text-muted-foreground text-sm">
            Penanda bersifat petunjuk untuk diperiksa, bukan bukti kecurangan.
            Pegawai dapat berganti HP atau meminjam ponsel rekan.
          </p>
          <ul className="divide-y rounded-xl border">
            {flagged.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 text-sm"
              >
                <span className="font-medium">{a.user.name}</span>
                <span className="text-muted-foreground">
                  {a.type === "IN" ? "Masuk" : "Pulang"} ·{" "}
                  {fmtTime(a.capturedAt)} WIB
                </span>
                <span className="flex flex-wrap gap-1">
                  {notes(a).map((n) => (
                    <span
                      key={n}
                      className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900"
                    >
                      {n}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {photos.length === 0 && (
        <EmptyState
          title="Belum ada foto pada tanggal ini"
          hint="Foto muncul setelah pegawai melakukan Absen Masuk. Pilih tanggal lain di atas, atau lihat ringkasan hari ini di Dashboard."
          href="/admin/dashboard"
          hrefLabel="Ke Dashboard"
        />
      )}
    </>
  );
}

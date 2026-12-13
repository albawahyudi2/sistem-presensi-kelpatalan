import Link from "next/link";
import { Clock, IdCard, KeyRound, LogOut, MapPin } from "lucide-react";
import { auth } from "@/auth";
import { logoutPegawai } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { getAssignedLocations } from "@/lib/attendance-service";

export default async function AkunPage() {
  const session = await auth();
  const userId = session!.user.id;
  const [user, locations] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId } }),
    getAssignedLocations(userId),
  ]);
  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const rows = [
    {
      Icon: MapPin,
      label: locations.length > 1 ? "Lokasi tugas" : "Lokasi tugas",
      value:
        locations.length === 0
          ? "Belum ada lokasi penugasan"
          : locations
              .map((l) => `${l.name} (area presensi ${l.radius} m)`)
              .join(", "),
    },
    { Icon: IdCard, label: "NIP / ID pegawai", value: user.nip },
    {
      Icon: Clock,
      label: "Jam kerja",
      value: "Senin–Kamis 07.30–15.30, Jumat 07.30–14.30",
    },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-[26px] leading-tight font-bold">Akun saya</h1>

      <section className="bg-card border-border space-y-5 rounded-3xl border p-5">
        <div className="flex items-center gap-4">
          <span className="bg-primary-soft text-success flex size-[72px] shrink-0 items-center justify-center rounded-full text-2xl font-bold">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="text-xl leading-tight font-bold">{user.name}</p>
            <p className="text-muted-foreground text-lg">{user.position}</p>
          </div>
        </div>
        {rows.map(({ Icon, label, value }) => (
          <div key={label} className="border-border flex gap-3 border-t pt-4">
            <Icon className="text-primary mt-1 size-6 shrink-0" aria-hidden />
            <div className="min-w-0">
              <p className="text-muted-foreground text-base">{label}</p>
              <p className="text-lg break-words">{value}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="space-y-3">
        <Link
          href="/ganti-password"
          className={buttonVariants({
            variant: "outline",
            size: "lg",
            className: "w-full",
          })}
        >
          <KeyRound className="size-6" aria-hidden />
          Ganti Password
        </Link>
        <form action={logoutPegawai}>
          <ConfirmButton
            title="Keluar dari aplikasi?"
            message="Anda perlu memasukkan NIP dan password lagi untuk masuk."
            confirmLabel="Ya, keluar"
            className={buttonVariants({
              variant: "outline",
              size: "lg",
              className: "w-full",
            })}
          >
            <LogOut className="size-6" aria-hidden />
            Keluar
          </ConfirmButton>
        </form>
      </div>
    </div>
  );
}

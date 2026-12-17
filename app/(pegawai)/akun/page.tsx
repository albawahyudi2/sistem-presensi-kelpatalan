import Link from "next/link";
import { Clock, IdCard, LogOut, MapPin } from "lucide-react";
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
      label: "Lokasi tugas",
      value:
        locations.length === 0
          ? "Belum ada lokasi penugasan"
          : locations
              .map((l) => `${l.name} · area ${l.radius} m`)
              .join(", "),
    },
    { Icon: IdCard, label: "NIP / ID pegawai", value: user.nip },
    {
      Icon: Clock,
      label: "Jam kerja",
      value: "Sen–Kam 07.30–15.30\nJum 07.30–14.30",
    },
  ];

  const outline = buttonVariants({
    variant: "outline",
    size: "lg",
    className: "w-full bg-primary-soft",
  });

  return (
    <div className="space-y-4">
      <section className="bg-primary text-primary-foreground flex flex-col items-center gap-3 rounded-[28px] px-5 py-8 text-center">
        <span
          aria-hidden
          className="bg-primary-soft text-primary flex size-20 items-center justify-center rounded-full text-[40px] font-extrabold"
        >
          {initials}
        </span>
        <div>
          <h1 className="text-2xl leading-tight font-extrabold">{user.name}</h1>
          <p className="mt-1 text-base font-medium">{user.position}</p>
        </div>
      </section>

      <section className="bg-card border-border rounded-3xl border px-[18px]">
        {rows.map(({ Icon, label, value }) => (
          <div
            key={label}
            className="border-border flex gap-3 border-b py-4 last:border-b-0"
          >
            <Icon className="mt-1 size-6 shrink-0" aria-hidden />
            <div className="min-w-0">
              <p className="text-muted-foreground text-base font-medium">
                {label}
              </p>
              <p className="text-lg font-bold break-words whitespace-pre-line">{value}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="space-y-3">
        <Link href="/ganti-password" className={outline}>
          <IdCard className="size-6" aria-hidden />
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
              className:
                "border-danger text-danger hover:bg-danger-soft w-full bg-background",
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

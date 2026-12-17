"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Briefcase,
  CalendarDays,
  ClipboardList,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  Menu,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

const MAIN = [
  { href: "/admin/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  {
    href: "/admin/verifikasi",
    label: "Verifikasi Dinas Luar",
    Icon: Briefcase,
  },
  { href: "/admin/foto", label: "Audit Foto", Icon: ImageIcon },
  { href: "/admin/peta", label: "Live Map", Icon: MapIcon },
  { href: "/admin/laporan", label: "Laporan", Icon: FileText },
];
const MASTER = [
  { href: "/admin/pegawai", label: "Pegawai", Icon: Users },
  { href: "/admin/lokasi", label: "Lokasi", Icon: MapPin },
  { href: "/admin/libur", label: "Hari Libur", Icon: CalendarDays },
  { href: "/admin/izin", label: "Izin / Sakit", Icon: ClipboardList },
];

export function AdminNav({
  pending,
  adminName,
  logout,
}: {
  pending: number;
  adminName: string;
  logout: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const initials = adminName
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const item = (n: (typeof MAIN)[number]) => {
    const active = pathname === n.href;
    return (
      <Link
        key={n.href}
        href={n.href}
        onClick={() => setOpen(false)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-[48px] items-center gap-3 rounded-2xl px-4 text-base font-semibold",
          active
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-foreground hover:bg-white/10",
        )}
      >
        <n.Icon className="size-6 shrink-0" aria-hidden />
        <span className="flex-1">{n.label}</span>
        {n.href === "/admin/verifikasi" && pending > 0 && (
          <span className="bg-danger rounded-full px-2.5 py-0.5 text-sm font-bold text-white">
            {pending}
          </span>
        )}
      </Link>
    );
  };

  return (
    <aside className="bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:h-dvh md:w-[260px] md:shrink-0 md:overflow-y-auto">
      <div className="border-sidebar-border flex items-center justify-between gap-3 border-b p-4 md:border-b-0 md:px-4 md:pt-6">
        <div className="flex items-center gap-3">
          <span className="bg-sidebar-primary flex size-11 items-center justify-center rounded-full">
            <Logo size={30} />
          </span>
          <div>
            <p className="text-xl leading-tight font-extrabold">Presensi</p>
            <p className="text-sm font-medium opacity-90">Kelurahan Patalan</p>
          </div>
        </div>
        <button
          type="button"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          aria-controls="admin-menu"
          onClick={() => setOpen((v) => !v)}
          className="border-sidebar-foreground/60 flex size-12 items-center justify-center rounded-2xl border-2 md:hidden"
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      <div
        id="admin-menu"
        className={cn(
          "flex-col gap-6 p-4 md:flex md:min-h-[calc(100dvh-96px)] md:px-4 md:pb-6",
          open ? "flex" : "hidden",
        )}
      >
        <nav className="flex flex-1 flex-col gap-1">
          {MAIN.map(item)}
          <p className="px-4 pt-5 pb-1 text-sm font-bold tracking-wide opacity-70">
            DATA MASTER
          </p>
          {MASTER.map(item)}
        </nav>
        <div className="border-sidebar-border space-y-3 border-t pt-4">
          <div className="flex items-center gap-3 px-2">
            <span className="bg-sidebar-primary text-sidebar-primary-foreground flex size-10 items-center justify-center rounded-full text-base font-bold">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">{adminName}</p>
              <p className="text-sm opacity-80">Admin Kelurahan</p>
            </div>
          </div>
          {logout}
        </div>
      </div>
    </aside>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, House, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Beranda", Icon: House },
  { href: "/riwayat", label: "Riwayat", Icon: CalendarDays },
  { href: "/akun", label: "Akun", Icon: User },
];

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="border-border bg-card fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex max-w-[480px] items-stretch">
        {TABS.map(({ href, label, Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className="flex flex-1 flex-col items-center gap-1 py-2.5"
            >
              <span
                className={cn(
                  "flex h-9 w-[68px] items-center justify-center rounded-full",
                  active
                    ? "bg-primary-soft text-primary"
                    : "text-muted-foreground",
                )}
              >
                <Icon className="size-7" aria-hidden />
              </span>
              <span
                className={cn(
                  "text-base font-semibold",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, House, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Beranda", Icon: House },
  { href: "/riwayat", label: "Riwayat", Icon: Clock },
  { href: "/akun", label: "Akun", Icon: User },
];

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 px-5 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div className="bg-primary mx-auto flex max-w-[440px] items-center gap-1 rounded-[36px] p-2">
        {TABS.map(({ href, label, Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[26px] px-1 py-2 text-base font-bold transition-[background-color,color,transform] duration-150 active:scale-[0.96] motion-reduce:transition-none",
                active
                  ? "bg-primary-soft text-primary"
                  : "text-primary-foreground",
              )}
            >
              <Icon className="size-6" aria-hidden />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

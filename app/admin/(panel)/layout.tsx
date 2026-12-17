import { logoutAdmin } from "@/app/actions";
import { AdminNav } from "@/components/admin-nav";
import { LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  const pending = await db.attendance.count({
    where: { status: "PENDING_APPROVAL", type: "IN", category: "DINAS_LUAR" },
  });

  return (
    <div className="min-h-dvh md:flex">
      <AdminNav
        pending={pending}
        adminName={admin.name}
        logout={
          <form action={logoutAdmin}>
            <button
              type="submit"
              className="border-sidebar-foreground flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 text-base font-bold hover:bg-white/10"
            >
              <LogOut className="size-5" aria-hidden />
              Keluar
            </button>
          </form>
        }
      />
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}

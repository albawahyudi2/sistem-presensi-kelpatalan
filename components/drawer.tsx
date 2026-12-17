"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * Panel samping kanan (Figma "Drawer tambah", 16:509). Dibuka lewat parameter URL
 * sehingga tetap bekerja setelah server mengembalikan galat validasi. Memakai
 * <dialog> bawaan: fokus terkunci di dalam panel dan tombol Esc menutup.
 */
export function Drawer({
  title,
  closeHref,
  children,
}: {
  title: string;
  closeHref: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const close = () => router.replace(closeHref, { scroll: false });

  return (
    <dialog
      ref={ref}
      aria-labelledby="drawer-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="bg-card text-foreground fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[440px] p-0 backdrop:bg-[#1f140f]/50"
    >
      <div className="flex h-full flex-col gap-4 px-7 py-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="drawer-title" className="text-[26px] leading-tight font-extrabold">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Tutup"
            className="hover:bg-primary-soft focus-visible:ring-ring/40 -mt-1 -mr-2 flex size-11 items-center justify-center rounded-xl outline-none focus-visible:ring-4"
          >
            <X className="size-6" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

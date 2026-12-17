"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  STALE_DEPLOY_MESSAGE,
  isStaleDeployError,
  reloadForUpdate,
} from "@/lib/stale-deploy";

// Jaring pengaman untuk galat yang tidak tertangkap (mis. formulir login/ganti
// password yang memanggil Server Action dari versi lama).
export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const stale = isStaleDeployError(error);

  useEffect(() => {
    if (stale) reloadForUpdate(1200);
  }, [stale]);

  return (
    <main className="bg-background flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <h1 className="text-[26px] leading-tight font-extrabold">
        {stale ? "Aplikasi diperbarui" : "Terjadi kendala"}
      </h1>
      <p className="text-muted-foreground max-w-sm text-lg font-medium">
        {stale
          ? STALE_DEPLOY_MESSAGE
          : "Halaman gagal dimuat. Coba lagi, atau hubungi admin kelurahan bila terus terjadi."}
      </p>
      <div className="flex w-full max-w-sm flex-col gap-3">
        <Button size="lg" onClick={() => window.location.reload()}>
          Muat ulang
        </Button>
        {!stale && (
          <Button size="lg" variant="outline" onClick={reset}>
            Coba lagi
          </Button>
        )}
      </div>
    </main>
  );
}

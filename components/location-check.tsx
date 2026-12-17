"use client";

import { useState } from "react";
import { CircleCheck, CircleX, LocateFixed, TriangleAlert } from "lucide-react";
import { PresenceMapLoader } from "@/components/presence-map-loader";
import type { MapLocation, MapMe } from "@/components/presence-map";
import { Button } from "@/components/ui/button";
import { getGpsFix, gpsHelpText } from "@/lib/client-geo";
import { checkGeofence } from "@/lib/geo";

type Status =
  | { kind: "idle" }
  | { kind: "loading"; accuracy?: number }
  | { kind: "inside"; name: string; distance: number }
  | { kind: "outside"; name: string; distance: number }
  | { kind: "poor"; accuracy: number }
  | { kind: "error"; message: string };

export function LocationCheck({ locations }: { locations: MapLocation[] }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [me, setMe] = useState<MapMe | null>(null);

  async function check() {
    setStatus({ kind: "loading" });
    try {
      const fix = await getGpsFix({
        onProgress: (b) =>
          setStatus({ kind: "loading", accuracy: Math.round(b.accuracy) }),
      });
      setMe(fix);
      const g = checkGeofence(fix, fix.accuracy, locations);
      if (g.ok) {
        setStatus({
          kind: "inside",
          name: g.location.name,
          distance: Math.round(g.distanceMeters),
        });
      } else if (g.reason === "POOR_ACCURACY") {
        setStatus({ kind: "poor", accuracy: Math.round(fix.accuracy) });
      } else if (g.nearest) {
        setStatus({
          kind: "outside",
          name: g.nearest.location.name,
          distance: Math.round(g.nearest.distanceMeters),
        });
      } else {
        setStatus({ kind: "error", message: "Lokasi tidak dapat dipastikan." });
      }
    } catch (e) {
      setStatus({
        kind: "error",
        message: e instanceof Error ? e.message : "Lokasi tidak tersedia.",
      });
    }
  }

  return (
    <section
      aria-label="Peta lokasi presensi"
      className="bg-card border-border space-y-4 rounded-3xl border p-4 shadow-sm"
    >
      <PresenceMapLoader
        locations={locations}
        pins={[]}
        me={me}
        className="h-64"
      />

      <div aria-live="polite">
        {status.kind === "inside" && (
          <p className="bg-success-soft text-success flex items-center gap-3 rounded-2xl p-4 text-lg font-semibold">
            <CircleCheck className="size-7 shrink-0" aria-hidden />
            <span>
              Di dalam area presensi
              <span className="block text-base font-normal">
                {status.distance} m dari {status.name}
              </span>
            </span>
          </p>
        )}
        {status.kind === "outside" && (
          <p className="bg-danger-soft text-danger flex items-center gap-3 rounded-2xl p-4 text-lg font-semibold">
            <CircleX className="size-7 shrink-0" aria-hidden />
            <span>
              Di luar area presensi
              <span className="block text-base font-normal">
                {status.distance} m dari {status.name}
              </span>
            </span>
          </p>
        )}
        {status.kind === "poor" && (
          <p className="bg-warning-soft text-warning flex items-center gap-3 rounded-2xl p-4 text-lg font-semibold">
            <TriangleAlert className="size-7 shrink-0" aria-hidden />
            <span className="text-base font-medium whitespace-pre-line">
              {gpsHelpText(status.accuracy)}
            </span>
          </p>
        )}
        {status.kind === "error" && (
          <p className="bg-danger-soft text-danger rounded-2xl p-4 text-lg">
            {status.message}
          </p>
        )}
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={check}
        disabled={status.kind === "loading"}
      >
        <LocateFixed className="size-6" aria-hidden />
        {status.kind === "loading"
          ? status.accuracy !== undefined
            ? `Mencari lokasi... ±${status.accuracy} m`
            : "Mencari lokasi..."
          : status.kind === "idle"
            ? "Cek lokasi saya"
            : "Cek lagi"}
      </Button>
    </section>
  );
}

"use client";

import dynamic from "next/dynamic";
import type { MapLocation, MapMe, MapPin } from "@/components/presence-map";

const PresenceMap = dynamic(() => import("@/components/presence-map"), {
  ssr: false,
  loading: () => (
    <div className="bg-muted h-64 w-full animate-pulse rounded-xl" />
  ),
});

export function PresenceMapLoader(props: {
  locations: MapLocation[];
  pins: MapPin[];
  me?: MapMe | null;
  className?: string;
}) {
  return <PresenceMap {...props} />;
}

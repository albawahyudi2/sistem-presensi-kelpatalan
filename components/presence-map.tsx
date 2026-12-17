"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";

export type MapLocation = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
};
export type MapPin = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  time: string;
  label: string;
  late: boolean;
};

function FitBounds({
  points,
  circles,
}: {
  points: [number, number][];
  circles: { center: [number, number]; radius: number }[];
}) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    // Ditunda satu bingkai: saat dirender pertama kali wadah peta bisa belum
    // berukuran final, dan Leaflet melempar galat bila dihitung pada ukuran 0.
    const id = requestAnimationFrame(() => {
      try {
        map.invalidateSize();
        if (points.length === 1) {
          map.setView(points[0], 16);
          return;
        }
        // Termasuk lingkaran radius agar area presensi tidak terpotong.
        const bounds = L.latLngBounds(points);
        for (const c of circles) {
          bounds.extend(L.circle(c.center, c.radius).getBounds());
        }
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 17 });
      } catch {
        // peta tetap tampil di posisi awal
      }
    });
    return () => cancelAnimationFrame(id);
  }, [map, points, circles]);
  return null;
}

export type MapMe = { latitude: number; longitude: number; accuracy: number };

// Peta dibatasi ke Pulau Jawa (dengan sedikit tepi laut) agar tidak bisa digeser
// ke luar dan ubin di luar wilayah itu tidak pernah diunduh.
const JAVA_BOUNDS = L.latLngBounds([-9.0, 105.0], [-5.6, 114.8]);
const JAVA_MIN_ZOOM = 8;

export default function PresenceMap({
  locations,
  pins,
  me,
  className = "h-[70vh]",
}: {
  locations: MapLocation[];
  pins: MapPin[];
  me?: MapMe | null;
  className?: string;
}) {
  const first = locations[0];
  const center: [number, number] = first
    ? [first.latitude, first.longitude]
    : [-7.9285979, 110.349427];
  const points = useMemo<[number, number][]>(
    () => [
      ...locations.map((l): [number, number] => [l.latitude, l.longitude]),
      ...pins.map((p): [number, number] => [p.latitude, p.longitude]),
      ...(me ? [[me.latitude, me.longitude] as [number, number]] : []),
    ],
    [locations, pins, me],
  );

  const circles = useMemo(
    () =>
      locations.map((l) => ({
        center: [l.latitude, l.longitude] as [number, number],
        radius: l.radius,
      })),
    [locations],
  );

  return (
    <MapContainer
      center={center}
      zoom={16}
      minZoom={JAVA_MIN_ZOOM}
      maxBounds={JAVA_BOUNDS}
      maxBoundsViscosity={1}
      scrollWheelZoom
      className={`${className} w-full rounded-xl`}
    >
      <FitBounds points={points} circles={circles} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        bounds={JAVA_BOUNDS}
        minZoom={JAVA_MIN_ZOOM}
        keepBuffer={1}
      />
      {locations.map((l) => (
        <Circle
          key={l.id}
          center={[l.latitude, l.longitude]}
          radius={l.radius}
          pathOptions={{ color: "#2563eb", fillOpacity: 0.12 }}
        >
          <Popup>
            <strong>{l.name}</strong>
            <br />
            Area presensi {l.radius} m
          </Popup>
        </Circle>
      ))}
      {me && (
        <CircleMarker
          center={[me.latitude, me.longitude]}
          radius={9}
          pathOptions={{
            color: "#fff",
            weight: 3,
            fillColor: "#2563eb",
            fillOpacity: 1,
          }}
        >
          <Popup>Posisi Anda saat ini</Popup>
        </CircleMarker>
      )}
      {pins.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.latitude, p.longitude]}
          radius={8}
          pathOptions={{
            color: "#fff",
            weight: 2,
            fillColor: p.late ? "#dc2626" : "#16a34a",
            fillOpacity: 1,
          }}
        >
          <Popup>
            <strong>{p.name}</strong>
            <br />
            {p.time} WIB · {p.label}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}

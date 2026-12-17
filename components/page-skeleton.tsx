// Kerangka halaman yang tampil seketika saat berpindah halaman, sementara data
// dari server dimuat. Dipakai oleh loading.tsx agar navigasi terasa langsung.
function Bar({ className }: { className: string }) {
  return (
    <div className={`bg-primary-soft motion-safe:animate-pulse rounded-2xl ${className}`} />
  );
}

export function PegawaiSkeleton() {
  return (
    <div role="status" aria-label="Memuat halaman" className="space-y-6">
      <div className="flex items-center gap-3">
        <Bar className="size-14 rounded-full" />
        <div className="flex-1 space-y-2">
          <Bar className="h-4 w-24" />
          <Bar className="h-6 w-44" />
        </div>
      </div>
      <Bar className="h-16 w-48" />
      <Bar className="h-20 w-full" />
      <Bar className="mx-auto size-52 rounded-full" />
      <Bar className="h-24 w-full" />
    </div>
  );
}

export function AdminSkeleton() {
  return (
    <div role="status" aria-label="Memuat halaman" className="space-y-6">
      <div className="space-y-3">
        <Bar className="h-9 w-64" />
        <Bar className="h-5 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Bar key={i} className="h-32" />
        ))}
      </div>
      <Bar className="h-80 w-full rounded-3xl" />
    </div>
  );
}

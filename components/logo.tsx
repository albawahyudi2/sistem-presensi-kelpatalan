import Image from "next/image";

// Logo resmi: ganti berkas public/logo-kelurahan.png lalu jalankan `npm run icons`.
export function Logo({
  size = 88,
  priority = false,
}: {
  size?: number;
  priority?: boolean;
}) {
  return (
    <Image
      src="/logo-kelurahan.png"
      alt="Logo Kelurahan Patalan"
      width={size}
      height={size}
      priority={priority}
      className="shrink-0 object-contain"
      style={{ width: size, height: size }}
    />
  );
}

import { Logo } from "@/components/logo";

/**
 * Kerangka halaman masuk.
 * HP: kepala cokelat dengan logo, lembar putih untuk formulir (Figma 14:70).
 * Desktop (lg): panel cokelat di kiri, kartu formulir di tengah kanan (Figma 33:2).
 */
export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="bg-primary lg:bg-background flex min-h-dvh flex-col lg:grid lg:grid-cols-2">
      <header className="flex flex-col items-center gap-5 px-10 pt-[72px] pb-9 text-center lg:bg-primary lg:items-start lg:justify-center lg:p-20 lg:text-left">
        <span className="bg-primary-soft flex size-24 items-center justify-center rounded-full">
          <Logo size={64} priority />
        </span>
        <p className="text-primary-foreground max-w-[310px] text-[28px] leading-tight font-extrabold lg:max-w-none lg:text-[52px] lg:leading-[1.2]">
          Presensi
          <span className="lg:block"> Kelurahan Patalan</span>
        </p>
        <p className="text-primary-foreground/85 hidden max-w-[560px] text-xl font-medium lg:block">
          Catat kehadiran pegawai dengan foto selfie dan lokasi, langsung dari
          HP.
        </p>
      </header>
      <div className="flex flex-1 lg:items-center lg:justify-center lg:p-10">
        <div className="bg-card mx-auto w-full max-w-[480px] flex-1 rounded-t-[36px] px-6 py-8 lg:flex-none lg:rounded-[32px] lg:border lg:p-10">
          <div className="space-y-[18px] lg:space-y-5">
            <div className="space-y-1">
              <h1 className="text-[26px] leading-tight font-extrabold lg:text-[34px]">
                {title}
              </h1>
              {subtitle && (
                <p className="text-muted-foreground text-base font-medium">
                  {subtitle}
                </p>
              )}
            </div>
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}

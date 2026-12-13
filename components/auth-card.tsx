import { Logo } from "@/components/logo";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="mx-auto w-full max-w-[440px] space-y-8">
        <header className="flex flex-col items-center gap-3 text-center">
          <Logo size={96} priority />
          <p className="text-primary text-base font-semibold">
            Kelurahan Patalan
          </p>
          <h1 className="text-[26px] leading-tight font-bold">{title}</h1>
          <p className="text-muted-foreground text-lg">{subtitle}</p>
        </header>
        {children}
      </div>
    </main>
  );
}

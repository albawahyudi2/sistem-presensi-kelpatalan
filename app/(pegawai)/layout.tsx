import { TabBar } from "@/components/tab-bar";

export default function PegawaiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background md:border-border mx-auto flex min-h-dvh w-full max-w-[480px] flex-col md:border-x">
      <main className="flex-1 px-5 pt-6 pb-32">{children}</main>
      <TabBar />
    </div>
  );
}

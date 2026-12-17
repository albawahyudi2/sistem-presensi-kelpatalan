import { Smartphone } from "lucide-react";
import { loginUnified } from "@/app/actions";
import { AuthCard } from "@/components/auth-card";
import { LoginForm } from "@/components/auth-forms";

export default function LoginPage() {
  return (
    <AuthCard title="Masuk">
      <LoginForm
        action={loginUnified}
        identifierLabel="NIP atau username"
        identifierHint="Pegawai memakai NIP, 18 angka tanpa spasi. Admin memakai username."
        passwordHint="Password awal sama dengan NIP."
      />
      <p className="text-muted-foreground text-center text-base font-medium lg:text-left">
        Lupa password? Hubungi admin Kelurahan Patalan.
      </p>
      <p className="bg-primary-soft hidden items-start gap-3 rounded-[18px] px-4 py-3.5 text-base font-bold lg:flex">
        <Smartphone className="size-6 shrink-0" aria-hidden />
        Presensi paling akurat dari HP. Aktifkan GPS dan izinkan kamera.
      </p>
    </AuthCard>
  );
}

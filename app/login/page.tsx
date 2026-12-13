import { loginUnified } from "@/app/actions";
import { AuthCard } from "@/components/auth-card";
import { LoginForm } from "@/components/auth-forms";

export default function LoginPage() {
  return (
    <AuthCard
      title="Presensi Kelurahan Patalan"
      subtitle="Masuk dengan NIP atau username dan password Anda"
    >
      <LoginForm
        action={loginUnified}
        identifierLabel="NIP atau username"
        identifierHint="Pegawai memakai NIP (18 angka, tanpa spasi). Admin memakai username."
      />
      <p className="text-muted-foreground text-center text-base">
        Lupa password? Hubungi admin Kelurahan Patalan.
      </p>
    </AuthCard>
  );
}

import { redirect } from "next/navigation";

// Login admin sudah digabung dengan halaman login pegawai.
export default function AdminLoginPage() {
  redirect("/login");
}

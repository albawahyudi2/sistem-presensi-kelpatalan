import type { NextAuthConfig } from "next-auth";

// Sesi berakhir bila tidak dipakai selama SESSION_IDLE_SECONDS (cookie diperbarui
// setiap kali aplikasi dibuka), dan paling lama SESSION_ABSOLUTE_MS sejak login
// walaupun terus dipakai. Setelah itu pengguna harus login ulang.
export const SESSION_IDLE_SECONDS = 60 * 60 * 12;
export const SESSION_ABSOLUTE_MS = 24 * 60 * 60 * 1000;

export const authConfig = {
  providers: [],
  session: { strategy: "jwt", maxAge: SESSION_IDLE_SECONDS },
  pages: { signIn: "/login" },
  callbacks: {
    jwt({ token, user }) {
      if (user) token.loginAt = Date.now();
      // Token lama (sebelum aturan ini) tanpa loginAt juga dianggap kedaluwarsa.
      if (!token.loginAt || Date.now() - token.loginAt > SESSION_ABSOLUTE_MS) {
        return null;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.mustChangePassword = token.mustChangePassword;
      return session;
    },
  },
} satisfies NextAuthConfig;

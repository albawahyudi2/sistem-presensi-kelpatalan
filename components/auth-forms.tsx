"use client";

import { useActionState, useState } from "react";
import { Check, Circle, Eye, EyeOff, TriangleAlert } from "lucide-react";
import type { FormState } from "@/app/actions";
import { TurnstileBox } from "@/components/turnstile-box";
import { Button } from "@/components/ui/button";
import {
  hasDigit,
  hasSpecial,
  hasUppercase,
  MIN_PASSWORD_LENGTH,
} from "@/lib/password";
import { cn } from "@/lib/utils";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const inputClass =
  "h-[60px] w-full rounded-2xl border-2 border-input bg-background px-4 text-lg font-medium outline-none placeholder:text-muted-foreground/70 focus:border-ring focus:ring-4 focus:ring-ring/25 aria-[invalid=true]:border-danger";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-base font-bold">{label}</span>
      {children}
      {hint && (
        <span className="text-muted-foreground block text-base font-medium">
          {hint}
        </span>
      )}
    </label>
  );
}

function PasswordInput({
  name,
  autoComplete,
  invalid,
  value,
  onChange,
  minLength,
  placeholder = "Ketik password",
}: {
  name: string;
  autoComplete: string;
  invalid?: boolean;
  value?: string;
  onChange?: (v: string) => void;
  minLength?: number;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input
        name={name}
        placeholder={placeholder}
        type={show ? "text" : "password"}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className={cn(inputClass, "pr-16")}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        aria-pressed={show}
        className="text-primary hover:bg-primary-soft focus-visible:ring-ring/40 absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl outline-none focus-visible:ring-4"
      >
        {show ? (
          <EyeOff aria-hidden className="size-6" />
        ) : (
          <Eye aria-hidden className="size-6" />
        )}
      </button>
    </span>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="bg-danger-soft text-danger flex items-start gap-3 rounded-2xl p-4 text-lg"
    >
      <TriangleAlert className="mt-0.5 size-6 shrink-0" aria-hidden />
      <p>{message}</p>
    </div>
  );
}

export function LoginForm({
  action,
  identifierLabel,
  identifierHint,
  passwordHint,
}: {
  action: Action;
  identifierLabel: string;
  identifierHint?: string;
  passwordHint?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-[18px]">
      {state.error && <ErrorBanner message={state.error} />}
      <Field label={identifierLabel} hint={identifierHint}>
        <input
          name="identifier"
          placeholder="Ketik NIP atau username"
          required
          defaultValue={state.identifier}
          autoComplete="username"
          inputMode="text"
          autoCapitalize="none"
          className={inputClass}
        />
      </Field>
      <Field label="Password" hint={passwordHint}>
        <PasswordInput
          name="password"
          autoComplete="current-password"
          invalid={Boolean(state.error)}
        />
      </Field>
      {state.captcha && <TurnstileBox />}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Memproses..." : "Masuk"}
      </Button>
    </form>
  );
}

function Rule({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 text-lg",
        ok ? "text-success" : "text-muted-foreground",
      )}
    >
      {ok ? (
        <Check className="size-6 shrink-0" aria-hidden />
      ) : (
        <Circle className="size-6 shrink-0" aria-hidden />
      )}
      {children}
    </li>
  );
}

export function ChangePasswordForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const lenOk = pw.length >= MIN_PASSWORD_LENGTH;
  const sameOk = again.length > 0 && pw === again;
  const upperOk = hasUppercase(pw);
  const digitOk = hasDigit(pw);
  const specialOk = hasSpecial(pw);
  const ready = lenOk && upperOk && digitOk && specialOk && sameOk;

  return (
    <form action={formAction} className="space-y-5">
      {state.error && <ErrorBanner message={state.error} />}
      <Field label="Password baru">
        <PasswordInput
          name="newPassword"
          autoComplete="new-password"
          value={pw}
          onChange={setPw}
          minLength={MIN_PASSWORD_LENGTH}
        />
      </Field>
      <Field label="Ulangi password baru">
        <PasswordInput
          name="confirmPassword"
          autoComplete="new-password"
          value={again}
          onChange={setAgain}
          minLength={MIN_PASSWORD_LENGTH}
        />
      </Field>
      <section className="bg-card border-border space-y-3 rounded-2xl border p-4">
        <p className="text-lg font-semibold">Syarat password</p>
        <ul className="space-y-2">
          <Rule ok={lenOk}>Minimal {MIN_PASSWORD_LENGTH} karakter</Rule>
          <Rule ok={upperOk}>Minimal 1 huruf kapital (A-Z)</Rule>
          <Rule ok={digitOk}>Minimal 1 angka (0-9)</Rule>
          <Rule ok={specialOk}>Minimal 1 karakter khusus, mis. ! @ # $ %</Rule>
          <Rule ok={sameOk}>Kedua isian sama</Rule>
        </ul>
        <p className="text-muted-foreground text-base">
          Password tidak boleh memuat NIP Anda (diperiksa saat disimpan).
        </p>
      </section>
      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={pending || !ready}
      >
        {pending ? "Menyimpan..." : "Simpan Password"}
      </Button>
    </form>
  );
}

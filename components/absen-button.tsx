import { Briefcase, Camera, ChevronRight, Lock, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

export type AbsenTone = "masuk" | "pulang" | "dinas";

const ICON = { masuk: Camera, pulang: LogOut, dinas: Briefcase } as const;

const ENABLED: Record<
  AbsenTone,
  { box: string; bubble: string; hint: string }
> = {
  masuk: {
    box: "bg-primary text-primary-foreground",
    bubble: "bg-white/20",
    hint: "text-primary-foreground/90",
  },
  pulang: {
    box: "bg-accent-yellow text-foreground",
    bubble: "bg-white/55",
    hint: "text-foreground/80",
  },
  dinas: {
    box: "border-2 border-input bg-card text-foreground",
    bubble: "bg-primary-soft text-primary",
    hint: "text-muted-foreground",
  },
};

export function AbsenButton({
  tone,
  title,
  hint,
  disabled,
  busy,
  onClick,
}: {
  tone: AbsenTone;
  title: string;
  hint: string;
  disabled?: boolean;
  busy?: boolean;
  onClick?: () => void;
}) {
  const Icon = ICON[tone];
  const s = ENABLED[tone];
  return (
    <button
      type="button"
      disabled={disabled || busy}
      onClick={onClick}
      className={cn(
        "flex min-h-[92px] w-full items-center gap-4 rounded-3xl px-5 py-4 text-left transition active:scale-[0.99]",
        disabled
          ? "border-border bg-secondary text-muted-foreground cursor-not-allowed border"
          : cn(s.box, "shadow-sm"),
      )}
    >
      <span
        className={cn(
          "flex size-[56px] shrink-0 items-center justify-center rounded-full",
          disabled ? "bg-card" : s.bubble,
        )}
      >
        <Icon className="size-7" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xl leading-tight font-bold">{title}</span>
        <span
          className={cn(
            "mt-0.5 block text-base leading-snug",
            disabled ? "text-muted-foreground" : s.hint,
          )}
        >
          {busy ? "Memproses..." : hint}
        </span>
      </span>
      {disabled ? (
        <Lock className="size-6 shrink-0" aria-hidden />
      ) : (
        <ChevronRight className="size-7 shrink-0" aria-hidden />
      )}
    </button>
  );
}

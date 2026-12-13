import { CircleCheck, CircleMinus, CircleX, Clock, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const TONES: Record<Tone, { cls: string; Icon: typeof Info }> = {
  success: { cls: "bg-success-soft text-success", Icon: CircleCheck },
  warning: { cls: "bg-warning-soft text-warning", Icon: Clock },
  danger: { cls: "bg-danger-soft text-danger", Icon: CircleX },
  info: { cls: "bg-info-soft text-info", Icon: Info },
  neutral: { cls: "bg-muted text-muted-foreground", Icon: CircleMinus },
};

export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  const { cls, Icon } = TONES[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-base font-semibold",
        cls,
        className,
      )}
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      {children}
    </span>
  );
}

export function attendanceBadge(rec: {
  category: string;
  status: string;
  lateMinutes: number;
}): { tone: Tone; label: string } {
  if (rec.category === "DINAS_LUAR") {
    if (rec.status === "APPROVED")
      return { tone: "success", label: "Dinas Luar disetujui" };
    if (rec.status === "REJECTED")
      return { tone: "danger", label: "Dinas Luar ditolak" };
    return { tone: "info", label: "Dinas Luar menunggu verifikasi" };
  }
  if (rec.status === "LATE")
    return { tone: "warning", label: `Terlambat ${rec.lateMinutes} menit` };
  if (rec.status === "REJECTED") return { tone: "danger", label: "Ditolak" };
  return { tone: "success", label: "Tepat waktu" };
}

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const DAY = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export type WeekDay = {
  key: string; // yyyy-MM-dd (WIB)
  day: number;
  present: boolean;
};

/** Strip tujuh hari (Senin-Minggu). Hari yang sudah presensi diberi centang. */
export function WeekStrip({
  days,
  todayKey,
}: {
  days: WeekDay[];
  todayKey: string;
}) {
  return (
    <div
      aria-label="Kehadiran minggu ini"
      className="bg-card border-border flex items-center justify-between rounded-[20px] border p-3"
    >
      {days.map((d, i) => {
        const isToday = d.key === todayKey;
        const future = d.key > todayKey;
        return (
          <div key={d.key} className="flex flex-col items-center gap-1.5">
            <span className="text-muted-foreground text-base font-semibold">
              {DAY[i]}
            </span>
            <span
              className={cn(
                "flex size-[38px] items-center justify-center rounded-full text-base font-bold",
                isToday
                  ? "bg-primary text-primary-foreground"
                  : d.present
                    ? "bg-success-soft text-success"
                    : "border-border border-[1.5px]",
                !isToday && !d.present && future && "text-muted-foreground",
              )}
            >
              {d.present && !isToday ? (
                <Check className="size-[22px]" aria-label="Hadir" />
              ) : (
                d.day
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

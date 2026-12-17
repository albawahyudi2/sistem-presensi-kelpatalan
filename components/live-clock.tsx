"use client";

import { useEffect, useState } from "react";

const TZ = "Asia/Jakarta";

export function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (!now) return <div className="h-[84px]" aria-hidden />;

  const time = new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(now)
    .replaceAll(".", ":");
  const date = new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  return (
    <div aria-live="off">
      <p className="flex items-end gap-2">
        <span className="text-[58px] leading-none font-extrabold tracking-tight tabular-nums">
          {time}
        </span>
        <span className="text-muted-foreground pb-1.5 text-lg font-bold">
          WIB
        </span>
      </p>
      <p className="text-muted-foreground mt-0.5 text-lg font-medium">{date}</p>
    </div>
  );
}

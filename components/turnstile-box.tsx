"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

type TurnstileApi = {
  render: (
    el: HTMLElement,
    opts: { sitekey: string; language?: string },
  ) => void;
};

export function TurnstileBox() {
  const ref = useRef<HTMLDivElement>(null);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

  useEffect(() => {
    let stop = false;
    const tryRender = () => {
      if (stop || !ref.current) return;
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
      if (api && siteKey && !ref.current.hasChildNodes()) {
        api.render(ref.current, { sitekey: siteKey, language: "id" });
      } else if (!ref.current.hasChildNodes()) {
        setTimeout(tryRender, 300);
      }
    };
    tryRender();
    return () => {
      stop = true;
    };
  }, [siteKey]);

  return (
    <div className="space-y-2">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
      />
      <div ref={ref} className="flex justify-center" />
    </div>
  );
}

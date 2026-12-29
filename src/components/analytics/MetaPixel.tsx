"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, Suspense } from "react";
import { pageview } from "@/lib/metaPixel";

function MetaCapiSyncInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      // Mirror the initial PageView fired by the inline <head> script with the exact same eventID
      const initialPvId = typeof window !== "undefined" ? window.__metaPvId : undefined;
      if (initialPvId) {
        delete window.__metaPvId;
        fetch("/api/meta-capi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventName: "PageView",
            eventId: initialPvId,
            eventSourceUrl: window.location.href,
          }),
          keepalive: true,
        }).catch(() => {});
      }
      return;
    }

    // Subsequent Next.js App Router navigations
    pageview();
  }, [pathname, searchParams]);

  return null;
}

export function MetaCapiPageViewSync() {
  return (
    <Suspense fallback={null}>
      <MetaCapiSyncInner />
    </Suspense>
  );
}

export const FB_PIXEL_ID = "1123225963439754";
export const TIKTOK_PIXEL_ID = "DBIUQE3C77UEENV8D9TG";

declare global {
  interface Window {
    fbq?: {
      (...args: unknown[]): void;
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      loaded?: boolean;
      version?: string;
    };
    _fbq?: unknown;
    __metaPvId?: string;
    ttq?: {
      track?: (event: string, params?: Record<string, unknown>) => void;
      page?: () => void;
      [key: string]: any;
    };
  }
}

export function generateEventId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function sendCapiMirror(payload: {
  eventName: "PageView" | "Contact";
  eventId: string;
  contentName?: string;
  contentCategory?: string;
}) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({
    ...payload,
    eventSourceUrl: window.location.href,
  });

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    try {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/meta-capi", blob)) return;
    } catch {
      // Fallback to fetch
    }
  }

  fetch("/api/meta-capi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

/**
 * Fires the default PageView event with a deduplicated eventID.
 */
export const pageview = (existingEventId?: string) => {
  if (typeof window !== "undefined") {
    const eventId = existingEventId || generateEventId("pv");
    if (typeof window.fbq === "function") {
      window.fbq("track", "PageView", {}, { eventID: eventId });
    }
    sendCapiMirror({ eventName: "PageView", eventId });
    if (typeof window.ttq?.page === "function") {
      window.ttq.page();
    }
  }
};

/**
 * Fires a custom or standard Meta Pixel event.
 */
export const trackEvent = (
  eventName: string,
  parameters: Record<string, unknown> = {},
  eventId?: string
) => {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    if (eventId) {
      window.fbq("track", eventName, parameters, { eventID: eventId });
    } else {
      window.fbq("track", eventName, parameters);
    }
  }
};

/**
 * Track user contact actions (WhatsApp / Phone click) with deduplication eventID.
 */
export const trackContact = (channel: "WhatsApp" | "Phone", label?: string) => {
  if (typeof window !== "undefined") {
    const eventId = generateEventId("cnt");
    const category = label || "Customer Inquiry";
    if (typeof window.fbq === "function") {
      window.fbq(
        "track",
        "Contact",
        {
          content_name: channel,
          content_category: category,
        },
        { eventID: eventId }
      );
    }
    sendCapiMirror({
      eventName: "Contact",
      eventId,
      contentName: channel,
      contentCategory: category,
    });
    if (typeof window.ttq?.track === "function") {
      window.ttq.track("Contact", {
        content_name: channel,
        description: category,
      });
    }
  }
};

// Deduplication cache to prevent firing duplicate events for the same order
const trackedOrderRefs = new Set<string>();

/**
 * Track lead submission event (Meta 'Lead' + TikTok 'SubmitForm')
 * Uses orderRef as the Meta eventID so browser Pixel and server CAPI deduplicate cleanly.
 */
export const trackLead = (
  packageName: string,
  packagePrice?: number,
  orderRef?: string
) => {
  if (typeof window === "undefined") return;

  // Prevent duplicate tracking if the same order is re-rendered or submitted repeatedly
  if (orderRef) {
    if (trackedOrderRefs.has(orderRef)) {
      return;
    }
    trackedOrderRefs.add(orderRef);
  }

  const eventId = orderRef || generateEventId("lead");

  // Meta Pixel 'Lead' event with matching eventID for CAPI deduplication
  if (typeof window.fbq === "function") {
    window.fbq(
      "track",
      "Lead",
      {
        content_name: packageName,
        value: packagePrice || 0,
        currency: "SAR",
        order_id: orderRef || undefined,
      },
      { eventID: eventId }
    );
  }

  // TikTok Pixel 'SubmitForm' event only (CompleteRegistration removed to avoid duplication)
  if (typeof window.ttq?.track === "function") {
    window.ttq.track("SubmitForm", {
      content_name: packageName,
      value: packagePrice || 0,
      currency: "SAR",
      event_id: orderRef || undefined,
    });
  }
};

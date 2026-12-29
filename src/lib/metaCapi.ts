import crypto from "crypto";

const FB_PIXEL_ID = process.env.NEXT_PUBLIC_FB_PIXEL_ID || "1123225963439754";
const META_CAPI_ACCESS_TOKEN = process.env.META_CAPI_ACCESS_TOKEN;

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

/**
 * Normalizes a Saudi or international phone number to digits-only with country code (966 for local 05xxxxxxxx)
 * before SHA-256 hashing as required by Meta CAPI.
 */
function normalizeAndHashPhone(phone?: string): string | undefined {
  if (!phone) return undefined;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return undefined;
  if (digits.startsWith("05") && digits.length === 10) {
    digits = "966" + digits.slice(1);
  } else if (digits.startsWith("5") && digits.length === 9) {
    digits = "966" + digits;
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  return sha256(digits);
}

export interface MetaCapiEventInput {
  eventName: "PageView" | "Contact" | "Lead" | string;
  eventId: string;
  eventSourceUrl?: string;
  clientIp?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
  phone?: string;
  name?: string;
  externalId?: string;
  value?: number;
  currency?: string;
  contentName?: string;
  contentCategory?: string;
}

export async function sendMetaCapiEvent(input: MetaCapiEventInput): Promise<{ sent: boolean; reason?: string }> {
  if (!META_CAPI_ACCESS_TOKEN) {
    return { sent: false, reason: "META_CAPI_ACCESS_TOKEN not configured" };
  }

  try {
    const userData: Record<string, unknown> = {
      country: [sha256("sa")],
    };

    if (input.clientIp && input.clientIp !== "lead_ip_default") {
      userData.client_ip_address = input.clientIp;
    }
    if (input.userAgent) {
      userData.client_user_agent = input.userAgent;
    }
    if (input.fbp) {
      userData.fbp = input.fbp;
    }
    if (input.fbc) {
      userData.fbc = input.fbc;
    }

    const hashedPhone = normalizeAndHashPhone(input.phone);
    if (hashedPhone) {
      userData.ph = [hashedPhone];
    }

    if (input.name && input.name.trim().length >= 2) {
      const parts = input.name.trim().split(/\s+/);
      userData.fn = [sha256(parts[0])];
      if (parts.length > 1) {
        userData.ln = [sha256(parts.slice(1).join(" "))];
      }
    }

    if (input.externalId) {
      userData.external_id = [sha256(input.externalId)];
    }

    const customData: Record<string, unknown> = {};
    if (typeof input.value === "number") {
      customData.value = input.value;
      customData.currency = input.currency || "SAR";
    }
    if (input.contentName) {
      customData.content_name = input.contentName;
    }
    if (input.contentCategory) {
      customData.content_category = input.contentCategory;
    }
    if (input.externalId) {
      customData.order_id = input.externalId;
    }

    const payload = {
      data: [
        {
          event_name: input.eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: input.eventId,
          action_source: "website",
          event_source_url: input.eventSourceUrl || "https://ruaadsa.vercel.app/",
          user_data: userData,
          ...(Object.keys(customData).length > 0 ? { custom_data: customData } : {}),
        },
      ],
    };

    const res = await fetch(
      `https://graph.facebook.com/v21.0/${FB_PIXEL_ID}/events?access_token=${encodeURIComponent(META_CAPI_ACCESS_TOKEN)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn("Meta CAPI non-OK response:", res.status, errText);
      return { sent: false, reason: `HTTP ${res.status}` };
    }

    return { sent: true };
  } catch (err) {
    console.warn("Meta CAPI error:", err);
    return { sent: false, reason: "network_error" };
  }
}

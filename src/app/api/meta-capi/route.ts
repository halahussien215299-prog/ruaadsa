import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendMetaCapiEvent } from "@/lib/metaCapi";

const capiEventSchema = z.object({
  eventName: z.enum(["PageView", "Contact"]),
  eventId: z.string().min(4).max(120),
  eventSourceUrl: z.string().max(500).optional(),
  contentName: z.string().max(120).optional(),
  contentCategory: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = capiEventSchema.parse(body);

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      undefined;
    const userAgent = req.headers.get("user-agent") || undefined;
    const fbp = req.cookies.get("_fbp")?.value;
    const fbc = req.cookies.get("_fbc")?.value;

    const result = await sendMetaCapiEvent({
      eventName: parsed.eventName,
      eventId: parsed.eventId,
      eventSourceUrl: parsed.eventSourceUrl || req.headers.get("referer") || undefined,
      clientIp,
      userAgent,
      fbp,
      fbc,
      contentName: parsed.contentName,
      contentCategory: parsed.contentCategory,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { ContractModel } from "@/models/Contract";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

const signSchema = z.object({
  signerName: z.string().trim().min(2, "يرجى كتابة الاسم الكامل").max(120),
  signatureDataUrl: z
    .string()
    .startsWith("data:image/", "التوقيع غير صالح")
    .max(600_000, "حجم صورة التوقيع كبير جداً"),
  clientStampDataUrl: z
    .string()
    .startsWith("data:image/", "صورة الختم غير صالحة")
    .max(600_000, "حجم صورة الختم كبير جداً")
    .optional()
    .or(z.literal("")),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "الخدمة غير متاحة حالياً" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const contract = await ContractModel.findOne({ token }).lean();
    if (!contract) {
      return NextResponse.json(
        { success: false, message: "رابط العقد غير موجود أو منتهي الصلاحية" },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: true, contract },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error loading public contract:", error);
    return NextResponse.json(
      { success: false, message: "تعذر تحميل العقد" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "الخدمة غير متاحة حالياً" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const existing = await ContractModel.findOne({ token });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "رابط العقد غير موجود" },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    if (existing.status === "signed") {
      return NextResponse.json(
        { success: false, message: "تم توقيع هذا العقد مسبقاً" },
        { status: 409, headers: NO_CACHE_HEADERS }
      );
    }

    const body = await req.json();
    const parsed = signSchema.parse(body);

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "";

    existing.status = "signed";
    existing.signerName = parsed.signerName;
    existing.signatureDataUrl = parsed.signatureDataUrl;
    if (parsed.clientStampDataUrl) {
      existing.clientStampDataUrl = parsed.clientStampDataUrl;
    }
    existing.signedAt = new Date();
    existing.signerIp = clientIp;
    await existing.save();

    return NextResponse.json(
      {
        success: true,
        contract: existing.toObject(),
        message: "تم توقيع العقد واعتماده بنجاح",
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: error.issues[0]?.message || "بيانات التوقيع غير صالحة" },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }
    console.error("Error signing contract:", error);
    return NextResponse.json(
      { success: false, message: "حدث خطأ أثناء حفظ التوقيع" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { ContractModel } from "@/models/Contract";
import { verifySignedSessionToken } from "@/lib/security";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

function checkAuth(req: NextRequest): boolean {
  const sessionCookie = req.cookies.get("rowad_admin_session");
  return verifySignedSessionToken(sessionCookie?.value);
}

const createContractSchema = z.object({
  docType: z.enum(["contract", "invoice", "quote"]).default("contract"),
  quoteValidity: z.string().trim().max(100).optional().default("7 أيام من تاريخ الإصدار"),
  docNumber: z.string().trim().min(1).max(80),
  issueDate: z.string().trim().min(1).max(40),
  clientName: z.string().trim().min(2, "اسم العميل مطلوب").max(120),
  clientPhone: z.string().trim().max(40).optional().default(""),
  clientBusiness: z.string().trim().max(150).optional().default(""),
  clientUnifiedNumber: z.string().trim().max(60).optional().default(""),
  clientIdNumber: z.string().trim().max(60).optional().default(""),
  clientCity: z.string().trim().max(80).optional().default(""),
  packageName: z.string().trim().min(1).max(150),
  baseAmount: z.number().min(0),
  discountAmount: z.number().min(0).optional().default(0),
  vatRate: z.enum(["0", "15"]).default("0"),
  vatAmount: z.number().min(0),
  totalAmount: z.number().min(0),
  paidAmount: z.number().min(0),
  remainingAmount: z.number().min(0),
  domainChoice: z.string().trim().max(100).optional().default(".com (مشمول)"),
  deliveryDays: z.string().trim().max(100).optional().default("3 - 5 أيام عمل"),
  salesRep: z.string().trim().max(100).optional().default(""),
  clauses: z
    .array(
      z.object({
        title: z.string().trim().max(200),
        content: z.string().trim().max(2500),
      })
    )
    .optional()
    .default([]),
  extraTerms: z.string().trim().max(1500).optional().default(""),
  agencyStampDataUrl: z.string().max(600_000).optional().default(""),
});

export async function GET(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json(
      { success: false, message: "غير مصرح لك بالوصول" },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "قاعدة البيانات غير متصلة حالياً" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const contracts = await ContractModel.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json(
      { success: true, contracts },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error fetching contracts:", error);
    return NextResponse.json(
      { success: false, message: "تعذر تحميل سجل العقود" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json(
      { success: false, message: "غير مصرح لك بالوصول" },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "قاعدة البيانات غير متصلة حالياً" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const body = await req.json();
    const parsed = createContractSchema.parse(body);

    const token = `ct_${crypto.randomBytes(6).toString("hex")}`;
    const created = await ContractModel.create({
      ...parsed,
      token,
      status: "pending",
    });

    return NextResponse.json(
      {
        success: true,
        contract: created,
        signPath: `/sign/${token}`,
        message: "تم إنشاء رابط التوقيع بنجاح",
      },
      { status: 201, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: error.issues[0]?.message || "بيانات غير صالحة" },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }
    console.error("Error creating contract link:", error);
    return NextResponse.json(
      { success: false, message: "تعذر إنشاء رابط التوقيع" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json(
      { success: false, message: "غير مصرح لك بالوصول" },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "قاعدة البيانات غير متصلة" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { success: false, message: "المعرّف مطلوب" },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    await ContractModel.findByIdAndDelete(id);
    return NextResponse.json(
      { success: true, message: "تم حذف العقد" },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error deleting contract:", error);
    return NextResponse.json(
      { success: false, message: "تعذر حذف العقد" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

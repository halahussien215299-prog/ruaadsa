import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { PackageModel } from "@/models/Package";
import { fetchPackagesFromDbOrFallback } from "@/lib/packagesService";
import { verifySignedSessionToken } from "@/lib/security";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

function checkAuth(req: NextRequest): boolean {
  const sessionCookie = req.cookies.get("rowad_admin_session");
  return verifySignedSessionToken(sessionCookie?.value);
}

const packageCreateSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-zA-Z0-9_-]+$/, "معرّف الباقة يجب أن يحتوي على أحرف إنجليزية وأرقام فقط")
    .optional(),
  serviceType: z.enum(["website", "store", "social"]).default("website"),
  name: z.string().trim().min(2, "اسم الباقة مطلوب").max(100),
  badge: z.string().trim().max(100).optional().default(""),
  isRecommended: z.boolean().optional().default(false),
  price: z.number().min(0, "السعر يجب أن يكون رقماً موجباً"),
  originalPrice: z.number().min(0).optional().nullable(),
  currency: z.string().trim().min(1).max(20).optional().default("ريال"),
  description: z.string().trim().max(600).optional().default(""),
  targetAudience: z.string().trim().max(200).optional().default(""),
  features: z.array(z.string().trim().min(1)).optional().default([]),
  pagesCount: z.string().trim().max(100).optional().default(""),
  deliveryDays: z.string().trim().max(100).optional().default(""),
  revisionRounds: z.string().trim().max(100).optional().default(""),
  supportDuration: z.string().trim().max(100).optional().default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

const packageUpdateSchema = packageCreateSchema.partial().extend({
  id: z.string().trim().min(1, "معرّف الباقة مطلوب"),
});

export async function GET(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json(
      { success: false, message: "غير مصرح لك بالوصول" },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const { packages, fromDatabase } = await fetchPackagesFromDbOrFallback({
      includeInactive: true,
    });

    return NextResponse.json(
      {
        success: true,
        fromDatabase,
        packages,
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error fetching admin packages:", error);
    return NextResponse.json(
      { success: false, message: "حدث خطأ أثناء جلب الباقات" },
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
    const parsed = packageCreateSchema.parse(body);

    const generatedId =
      parsed.id ||
      `${parsed.serviceType === "store" ? "store" : "pkg"}-${Date.now().toString(36)}`;

    const exists = await PackageModel.findOne({ id: generatedId }).lean();
    if (exists) {
      return NextResponse.json(
        { success: false, message: "يوجد باقة بنفس المعرّف بالفعل" },
        { status: 409, headers: NO_CACHE_HEADERS }
      );
    }

    const createPayload: Record<string, any> = {
      ...parsed,
      id: generatedId,
    };
    if (parsed.originalPrice === null || parsed.originalPrice === undefined) {
      delete createPayload.originalPrice;
    }

    const created = await PackageModel.create(createPayload);

    return NextResponse.json(
      {
        success: true,
        package: created,
        message: "تم إضافة الباقة بنجاح",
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
    console.error("Error creating package:", error);
    return NextResponse.json(
      { success: false, message: "تعذر إضافة الباقة" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function PATCH(req: NextRequest) {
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
    const parsed = packageUpdateSchema.parse(body);
    const { id, originalPrice, ...rest } = parsed;

    const updateOp: Record<string, any> = { $set: rest };
    if (originalPrice === null) {
      updateOp.$unset = { originalPrice: 1 };
    } else if (originalPrice !== undefined) {
      updateOp.$set.originalPrice = originalPrice;
    }

    const updated = await PackageModel.findOneAndUpdate({ id }, updateOp, {
      new: true,
    }).lean();

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "الباقة غير موجودة" },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        package: updated,
        message: "تم تحديث الباقة بنجاح",
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: error.issues[0]?.message || "بيانات غير صالحة" },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }
    console.error("Error updating package:", error);
    return NextResponse.json(
      { success: false, message: "تعذر تحديث الباقة" },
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
        { success: false, message: "قاعدة البيانات غير متصلة حالياً" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "معرّف الباقة مطلوب" },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const deleted = await PackageModel.findOneAndDelete({ id }).lean();
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "الباقة غير موجودة" },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "تم حذف الباقة بنجاح",
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error deleting package:", error);
    return NextResponse.json(
      { success: false, message: "تعذر حذف الباقة" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

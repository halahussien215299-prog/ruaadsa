import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { SiteContentModel } from "@/models/SiteContent";
import { fetchSiteContentFromDbOrFallback } from "@/lib/siteContentService";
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

export async function GET(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json(
      { success: false, message: "غير مصرح لك بالوصول" },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const { content, fromDatabase } = await fetchSiteContentFromDbOrFallback();
    return NextResponse.json(
      { success: true, fromDatabase, content },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error fetching admin site content:", error);
    return NextResponse.json(
      { success: false, message: "تعذر تحميل إعدادات الموقع" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function PUT(req: NextRequest) {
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
    const { contact, hero, promo, faqs, portfolio } = body;

    const updated = await SiteContentModel.findOneAndUpdate(
      { key: "main" },
      {
        $set: {
          ...(contact ? { contact } : {}),
          ...(hero ? { hero } : {}),
          ...(promo ? { promo } : {}),
          ...(Array.isArray(faqs) ? { faqs } : {}),
          ...(Array.isArray(portfolio) ? { portfolio } : {}),
        },
      },
      { new: true, upsert: true }
    ).lean();

    return NextResponse.json(
      {
        success: true,
        content: updated,
        message: "تم حفظ إعدادات الموقع بنجاح",
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error saving admin site content:", error);
    return NextResponse.json(
      { success: false, message: "حدث خطأ أثناء حفظ الإعدادات" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

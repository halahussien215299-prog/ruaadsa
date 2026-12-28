import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ChatSessionModel } from "@/models/ChatSession";
import { verifySignedSessionToken, sanitizeSearchString } from "@/lib/security";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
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
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "قاعدة البيانات غير متصلة حالياً" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const { searchParams } = new URL(req.url);
    const rawSearch = searchParams.get("search");

    const query: Record<string, any> = {};
    if (rawSearch && rawSearch.trim()) {
      const sanitized = sanitizeSearchString(rawSearch.trim());
      query["messages.content"] = { $regex: sanitized, $options: "i" };
    }

    const sessions = await ChatSessionModel.find(query)
      .sort({ lastMessageAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json(
      {
        success: true,
        sessions,
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error fetching chat logs:", error);
    return NextResponse.json(
      { success: false, message: "تعذر تحميل سجل المحادثات" },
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
    const sessionId = searchParams.get("sessionId");
    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: "معرّف المحادثة مطلوب" },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    await ChatSessionModel.findOneAndDelete({ sessionId });
    return NextResponse.json(
      { success: true, message: "تم حذف المحادثة" },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error deleting chat log:", error);
    return NextResponse.json(
      { success: false, message: "تعذر حذف المحادثة" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

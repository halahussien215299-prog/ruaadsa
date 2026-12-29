import { NextRequest, NextResponse } from "next/server";
import { verifySignedSessionToken } from "@/lib/security";
import { sendTestPushNotification } from "@/lib/webPush";

export async function POST(req: NextRequest) {
  const sessionCookie = req.cookies.get("rowad_admin_session");
  if (!verifySignedSessionToken(sessionCookie?.value)) {
    return NextResponse.json({ success: false, message: "غير مصرح لك" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint : undefined;
    const result = await sendTestPushNotification(endpoint);
    return NextResponse.json({
      success: true,
      ...result,
      message:
        result.sent > 0
          ? "تم إرسال إشعار تجريبي لجهازك بنجاح"
          : "لا يوجد أجهزة مشتركه حالياً",
    });
  } catch (err) {
    console.error("Test push error:", err);
    return NextResponse.json(
      { success: false, message: "تعذر إرسال الإشعار التجريبي" },
      { status: 500 }
    );
  }
}

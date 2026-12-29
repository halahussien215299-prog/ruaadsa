import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { PushSubscriptionModel } from "@/models/PushSubscription";
import { verifySignedSessionToken } from "@/lib/security";

function checkAuth(req: NextRequest): boolean {
  const sessionCookie = req.cookies.get("rowad_admin_session");
  return verifySignedSessionToken(sessionCookie?.value);
}

const subscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export async function GET(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json({ success: false, message: "غير مصرح لك" }, { status: 401 });
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
  const { searchParams } = new URL(req.url);
  const endpoint = searchParams.get("endpoint");

  let subscribed = false;
  let unreadCount = 0;

  try {
    const db = await connectToDatabase();
    if (db && endpoint) {
      const sub = await PushSubscriptionModel.findOne({ endpoint }).lean();
      if (sub) {
        subscribed = true;
        unreadCount = sub.unreadCount || 0;
      }
    }
  } catch (err) {
    console.error("Push status check error:", err);
  }

  return NextResponse.json({
    success: true,
    vapidPublicKey: publicKey,
    configured: Boolean(publicKey && process.env.VAPID_PRIVATE_KEY),
    subscribed,
    unreadCount,
  });
}

export async function POST(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json({ success: false, message: "غير مصرح لك" }, { status: 401 });
  }

  try {
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "تعذر الاتصال بقاعدة البيانات" },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = subscriptionSchema.parse(body);

    await PushSubscriptionModel.findOneAndUpdate(
      { endpoint: parsed.endpoint },
      {
        endpoint: parsed.endpoint,
        keys: parsed.keys,
        userAgent: req.headers.get("user-agent") || "",
        unreadCount: 0,
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      success: true,
      message: "تم تفعيل إشعارات العملاء الجدد بنجاح",
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "بيانات الاشتراك غير صالحة" },
        { status: 400 }
      );
    }
    console.error("Push subscribe error:", err);
    return NextResponse.json(
      { success: false, message: "تعذر حفظ اشتراك الإشعارات" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json({ success: false, message: "غير مصرح لك" }, { status: 401 });
  }

  try {
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "تعذر الاتصال بقاعدة البيانات" },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => ({}));
    if (body?.endpoint && typeof body.endpoint === "string") {
      await PushSubscriptionModel.deleteOne({ endpoint: body.endpoint });
    }

    return NextResponse.json({ success: true, message: "تم إيقاف الإشعارات" });
  } catch (err) {
    console.error("Push unsubscribe error:", err);
    return NextResponse.json(
      { success: false, message: "تعذر إيقاف الإشعارات" },
      { status: 500 }
    );
  }
}

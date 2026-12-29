import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { PushSubscriptionModel } from "@/models/PushSubscription";
import { verifySignedSessionToken } from "@/lib/security";

export async function POST(req: NextRequest) {
  const sessionCookie = req.cookies.get("rowad_admin_session");
  if (!verifySignedSessionToken(sessionCookie?.value)) {
    return NextResponse.json({ success: false, message: "غير مصرح لك" }, { status: 401 });
  }

  try {
    const db = await connectToDatabase();
    if (db) {
      await PushSubscriptionModel.updateMany({}, { $set: { unreadCount: 0 } });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Push clear error:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

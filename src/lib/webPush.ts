import * as webpush from "web-push";
import { connectToDatabase } from "@/lib/mongodb";
import { PushSubscriptionModel } from "@/models/PushSubscription";

let vapidConfigured = false;

function ensureVapidConfigured(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@rowaddigital.sa";

  if (!publicKey || !privateKey) {
    return false;
  }

  if (!vapidConfigured) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidConfigured = true;
  }

  return true;
}

export interface LeadNotificationPayload {
  name: string;
  packageName: string;
  phone: string;
  reference: string;
}

/**
 * Increments unreadCount on all admin push subscriptions and dispatches a Web Push notification.
 */
export async function sendNewLeadPushNotification(
  lead: LeadNotificationPayload
): Promise<{ sent: number; failed: number }> {
  if (!ensureVapidConfigured()) {
    console.warn("Web Push skipped: VAPID keys are not configured.");
    return { sent: 0, failed: 0 };
  }

  const db = await connectToDatabase();
  if (!db) return { sent: 0, failed: 0 };

  const subscriptions = await PushSubscriptionModel.find().lean();
  if (!subscriptions.length) return { sent: 0, failed: 0 };

  let sent = 0;
  let failed = 0;

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        const updated = await PushSubscriptionModel.findByIdAndUpdate(
          sub._id,
          { $inc: { unreadCount: 1 }, $set: { lastNotifiedAt: new Date() } },
          { new: true }
        ).lean();

        const badgeCount = updated?.unreadCount ?? 1;
        const title =
          badgeCount > 1
            ? `عميل جديد (${badgeCount} عملاء بانتظارك)`
            : "عميل جديد سجل بياناته!";

        const payload = JSON.stringify({
          title,
          body: `${lead.name} — ${lead.packageName}\nجوال: ${lead.phone}`,
          badgeCount,
          tag: "rowad-new-lead",
          url: "/admin",
          leadReference: lead.reference,
        });

        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.keys.p256dh,
              auth: sub.keys.auth,
            },
          },
          payload,
          { TTL: 86400, urgency: "high" }
        );
        sent += 1;
      } catch (err: unknown) {
        failed += 1;
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await PushSubscriptionModel.deleteOne({ _id: sub._id }).catch(() => {});
        } else {
          console.error("Web Push send error:", err);
        }
      }
    })
  );

  return { sent, failed };
}

/**
 * Sends a test push notification to all registered admin devices (or a specific endpoint).
 */
export async function sendTestPushNotification(
  targetEndpoint?: string
): Promise<{ sent: number; failed: number }> {
  if (!ensureVapidConfigured()) {
    throw new Error("VAPID keys are not configured");
  }

  const db = await connectToDatabase();
  if (!db) throw new Error("Database not connected");

  const query = targetEndpoint ? { endpoint: targetEndpoint } : {};
  const subscriptions = await PushSubscriptionModel.find(query).lean();

  let sent = 0;
  let failed = 0;

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        const updated = await PushSubscriptionModel.findByIdAndUpdate(
          sub._id,
          { $inc: { unreadCount: 1 }, $set: { lastNotifiedAt: new Date() } },
          { new: true }
        ).lean();

        const badgeCount = updated?.unreadCount ?? 1;
        const payload = JSON.stringify({
          title: "تجربة إشعار رواد الرقمية",
          body: `تم تفعيل الإشعارات بنجاح! شارة التطبيق الحالية: ${badgeCount}`,
          badgeCount,
          tag: "rowad-new-lead",
          url: "/admin",
        });

        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.keys.p256dh,
              auth: sub.keys.auth,
            },
          },
          payload,
          { TTL: 3600, urgency: "high" }
        );
        sent += 1;
      } catch (err: unknown) {
        failed += 1;
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await PushSubscriptionModel.deleteOne({ _id: sub._id }).catch(() => {});
        }
      }
    })
  );

  return { sent, failed };
}

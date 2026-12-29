self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Network-first pass-through so admin data is always live
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data = {
    title: "عميل جديد سجل بياناته!",
    body: "افتح لوحة التحكم لمتابعة الطلب",
    badgeCount: 1,
    tag: "rowad-new-lead",
    url: "/admin",
  };

  try {
    const parsed = event.data.json();
    data = { ...data, ...parsed };
  } catch {
    data.body = event.data.text() || data.body;
  }

  const badgeCount = typeof data.badgeCount === "number" ? data.badgeCount : 1;

  event.waitUntil(
    (async () => {
      // Set numeric badge on installed PWA app icon (1, 2, 3...)
      if (self.navigator && "setAppBadge" in self.navigator) {
        try {
          await self.navigator.setAppBadge(badgeCount);
        } catch {
          // Ignore if unsupported on current OS/browser
        }
      }

      // Notify any open /admin tabs so they can play the sound chime & refresh immediately
      const clientList = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      let hasVisibleAdmin = false;
      for (const client of clientList) {
        if (client.url.includes("/admin")) {
          if (client.visibilityState === "visible") {
            hasVisibleAdmin = true;
          }
          client.postMessage({
            type: "NEW_LEAD_PUSH",
            payload: data,
          });
        }
      }

      // Show OS notification with sound & vibration when app is in background or closed
      await self.registration.showNotification(data.title, {
        body: data.body,
        icon: "/images/logo.png",
        badge: "/images/logo.png",
        tag: data.tag || "rowad-new-lead",
        renotify: true,
        silent: false,
        vibrate: [250, 100, 250, 100, 300],
        dir: "rtl",
        lang: "ar",
        data: {
          url: data.url || "/admin",
          badgeCount,
          hasVisibleAdmin,
        },
      });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = event.notification?.data?.url || "/admin";

  event.waitUntil(
    (async () => {
      // Clear badge & close remaining notifications when user taps notification to open dashboard
      if (self.navigator && "clearAppBadge" in self.navigator) {
        try {
          await self.navigator.clearAppBadge();
        } catch {}
      }

      const activeNotifications = await self.registration.getNotifications();
      for (const n of activeNotifications) {
        n.close();
      }

      const clientList = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of clientList) {
        if (client.url.includes("/admin") && "focus" in client) {
          await client.focus();
          client.postMessage({ type: "CLEAR_NOTIFICATIONS_DONE" });
          return;
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CLEAR_NOTIFICATIONS") {
    event.waitUntil(
      (async () => {
        if (self.navigator && "clearAppBadge" in self.navigator) {
          try {
            await self.navigator.clearAppBadge();
          } catch {}
        }
        const notifications = await self.registration.getNotifications();
        for (const n of notifications) {
          n.close();
        }
      })()
    );
  }
});

"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { siteConfig, getAllPackages } from "@/config/site";
import { playLeadNotificationSound, unlockNotificationAudio } from "@/lib/notificationSound";
import { PackageManager } from "@/components/admin/PackageManager";
import { SiteContentManager } from "@/components/admin/SiteContentManager";
import { ChatLogsManager } from "@/components/admin/ChatLogsManager";
import { FinanceManager } from "@/components/admin/FinanceManager";
import { ContractInvoiceManager } from "@/components/admin/ContractInvoiceManager";
import {
  Users,
  Clock,
  CheckCircle2,
  Phone,
  MessageCircle,
  Search,
  Filter,
  Trash2,
  LogOut,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Download,
  AlertCircle,
  Eye,
  KeyRound,
  Lock,
  Layers,
  Sliders,
  Bot,
  Wallet,
  FileText,
  Plus,
  X,
  Smartphone,
  Bell,
  BellRing,
  BellOff,
  Volume2,
} from "lucide-react";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

interface LeadItem {
  _id: string;
  reference: string;
  name: string;
  phone: string;
  business?: string;
  packageId: string;
  packageName: string;
  serviceType?: "website" | "store";
  price?: number;
  timeline: string;
  contactMethod: string;
  status: "new" | "contacted" | "interested" | "not_interested" | "won" | "closed";
  priority: "high" | "medium" | "low";
  notes?: string;
  saleAmount?: number;
  source?: string;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [metrics, setMetrics] = useState({ total: 0, new: 0, contacted: 0, won: 0 });
  const [actionMsg, setActionMsg] = useState("");
  const [fetchError, setFetchError] = useState("");
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<
    "leads" | "packages" | "content" | "chat_logs" | "finance" | "contracts"
  >("leads");

  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [installHint, setInstallHint] = useState("");

  // Push notifications & badge state
  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission>("default");
  const [pushLoading, setPushLoading] = useState(false);
  const [vapidPublicKey, setVapidPublicKey] = useState("");
  const prevTotalLeadsRef = useRef<number | null>(null);

  const clearAdminNotificationsAndBadge = useCallback(async () => {
    if (typeof window === "undefined") return;
    try {
      const nav = navigator as Navigator & { clearAppBadge?: () => Promise<void> };
      if (typeof nav.clearAppBadge === "function") {
        await nav.clearAppBadge();
      }
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration("/admin");
        reg?.active?.postMessage({ type: "CLEAR_NOTIFICATIONS" });
        const notifications = await reg?.getNotifications();
        notifications?.forEach((n) => n.close());
      }
      await fetch("/api/admin/push/clear", { method: "POST" });
    } catch {
      // Ignore non-critical badge clear errors
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/admin/sw.js", { scope: "/admin" }).catch(() => {});
    }
    const supported =
      "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setPushSupported(supported);
    if ("Notification" in window) {
      setPushPermission(Notification.permission);
    }
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  const handleInstallAdminApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return;
    }
    setInstallHint(
      "لتثبيت لوحة الإدارة كتطبيق: من قائمة المتصفح (⋮ في أندرويد أو مشاركة في آيفون) اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»."
    );
    setTimeout(() => setInstallHint(""), 8000);
  };
  const [savingLead, setSavingLead] = useState(false);
  const [newLead, setNewLead] = useState({
    name: "",
    phone: "",
    business: "",
    serviceType: "website" as "website" | "store" | "social",
    packageId: "business",
    status: "new",
    timeline: "فوراً",
    contactMethod: "واتساب",
    notes: "",
  });

  const handleServiceTypeChange = (svc: "website" | "store" | "social") => {
    const filtered = getAllPackages().filter((p) => p.serviceType === svc);
    setNewLead({
      ...newLead,
      serviceType: svc,
      packageId: filtered[0]?.id || "business",
    });
  };

  const handleCreateManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLead(true);
    setFetchError("");
    try {
      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newLead),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAddLeadOpen(false);
        setNewLead({
          name: "",
          phone: "",
          business: "",
          serviceType: "website",
          packageId: "business",
          status: "new",
          timeline: "فوراً",
          contactMethod: "واتساب",
          notes: "",
        });
        setActionMsg("تم إضافة العميل بنجاح ✅");
        setTimeout(() => setActionMsg(""), 3500);
        await fetchLeads();
      } else {
        setFetchError(data.message || "تعذر إضافة العميل");
      }
    } catch {
      setFetchError("خطأ في الاتصال بالخادم");
    } finally {
      setSavingLead(false);
    }
  };

  // Check auth and fetch leads
  const fetchLeads = async () => {
    setLoadingLeads(true);
    setFetchError("");
    try {
      const url = new URL("/api/admin/leads", window.location.origin);
      if (statusFilter !== "all") url.searchParams.set("status", statusFilter);
      if (search.trim()) url.searchParams.set("search", search.trim());
      url.searchParams.set("_t", Date.now().toString());

      const res = await fetch(url.toString(), {
        cache: "no-store",
        headers: {
          "Pragma": "no-cache",
          "Cache-Control": "no-cache",
        },
      });

      if (res.status === 401) {
        setIsAuthenticated(false);
        setLeads([]);
        return;
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setIsAuthenticated(true);
        setDbConnected(true);
        setLeads(data.leads || []);
        if (data.metrics) {
          if (
            prevTotalLeadsRef.current !== null &&
            data.metrics.total > prevTotalLeadsRef.current
          ) {
            playLeadNotificationSound();
            setActionMsg("وصل عميل جديد الآن! 🔔");
            setTimeout(() => setActionMsg(""), 5000);
          }
          prevTotalLeadsRef.current = data.metrics.total;
          setMetrics(data.metrics);
        }
      } else {
        setDbConnected(false);
        setFetchError(data.message || "تعذر تحميل البيانات من قاعدة البيانات");
      }
    } catch (err: any) {
      console.error(err);
      setDbConnected(false);
      setFetchError("خطأ في الاتصال بالخادم. يرجى التحقق من الاتصال وإعادة المحاولة.");
    } finally {
      setLoadingLeads(false);
    }
  };

  useEffect(() => {
    fetchLeads();
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchLeads();
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [statusFilter]);

  // Sync push subscription status, clear badge on open/focus, and listen for live SW push messages
  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") return;

    clearAdminNotificationsAndBadge();

    const checkSubscription = async () => {
      try {
        let currentEndpoint = "";
        if ("serviceWorker" in navigator && "PushManager" in window) {
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.getSubscription();
          currentEndpoint = sub?.endpoint || "";
        }
        const url = new URL("/api/admin/push/subscribe", window.location.origin);
        if (currentEndpoint) url.searchParams.set("endpoint", currentEndpoint);
        const res = await fetch(url.toString(), { cache: "no-store" });
        const data = await res.json();
        if (res.ok && data.success) {
          if (data.vapidPublicKey) setVapidPublicKey(data.vapidPublicKey);
          setPushSubscribed(Boolean(data.subscribed && currentEndpoint));
        }
      } catch {
        // Ignore
      }
    };

    checkSubscription();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        clearAdminNotificationsAndBadge();
        fetchLeads();
      }
    };

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === "NEW_LEAD_PUSH") {
        playLeadNotificationSound();
        setActionMsg("عميل جديد سجل بياناته الآن! 🔔");
        setTimeout(() => setActionMsg(""), 5000);
        fetchLeads();
        if (document.visibilityState === "visible") {
          clearAdminNotificationsAndBadge();
        }
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", handleSwMessage);
    }

    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", handleSwMessage);
      }
    };
  }, [isAuthenticated, clearAdminNotificationsAndBadge]);

  const handleEnablePushNotifications = async () => {
    if (!pushSupported) return;
    setPushLoading(true);
    await unlockNotificationAudio();

    try {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);

      if (permission !== "granted") {
        setFetchError("يرجى السماح بالإشعارات من إعدادات المتصفح لتصلك تنبيهات العملاء.");
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      let publicKey = vapidPublicKey;
      if (!publicKey) {
        const keyRes = await fetch("/api/admin/push/subscribe", { cache: "no-store" });
        const keyData = await keyRes.json();
        publicKey = keyData.vapidPublicKey || "";
        setVapidPublicKey(publicKey);
      }

      if (!publicKey) {
        setFetchError("مفاتيح الإشعارات (VAPID) غير مضبوطة على الخادم.");
        return;
      }

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const subJson = sub.toJSON();
      const saveRes = await fetch("/api/admin/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: sub.endpoint,
          keys: {
            p256dh: subJson.keys?.p256dh || "",
            auth: subJson.keys?.auth || "",
          },
        }),
      });

      const saveData = await saveRes.json();
      if (saveRes.ok && saveData.success) {
        setPushSubscribed(true);
        await playLeadNotificationSound();
        setActionMsg("تم تفعيل إشعارات العملاء بالصوت وشارة التطبيق بنجاح! 🔔");
        setTimeout(() => setActionMsg(""), 5000);
      } else {
        setFetchError(saveData.message || "تعذر تفعيل الإشعارات");
      }
    } catch (err) {
      console.error("Enable push error:", err);
      setFetchError("تعذر تفعيل الإشعارات على هذا الجهاز.");
    } finally {
      setPushLoading(false);
    }
  };

  const handleTestPushNotification = async () => {
    await unlockNotificationAudio();
    await playLeadNotificationSound();
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      const res = await fetch("/api/admin/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: sub?.endpoint }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionMsg(data.message || "تم إرسال إشعار تجريبي ✅");
        setTimeout(() => setActionMsg(""), 4000);
      }
    } catch {
      setFetchError("تعذر إرسال الإشعار التجريبي");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsAuthenticated(true);
        setPassword("");
        fetchLeads();
      } else {
        setAuthError(data.message || "كلمة المرور غير صحيحة");
      }
    } catch {
      setAuthError("تعذر الاتصال بالخادم");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setIsAuthenticated(false);
    setLeads([]);
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch("/api/admin/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setLeads((prev) =>
          prev.map((lead) => (lead._id === id ? { ...lead, status: newStatus as any } : lead))
        );
        setActionMsg("تم تحديث حالة الطلب بنجاح");
        setTimeout(() => setActionMsg(""), 3000);
      }
    } catch {
      alert("حدث خطأ أثناء التحديث");
    }
  };

  const handleDeleteLead = async (id: string, name: string) => {
    if (!confirm(`هل أنت متأكد من حذف طلب العميل: ${name}؟`)) return;

    try {
      const res = await fetch(`/api/admin/leads?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setLeads((prev) => prev.filter((l) => l._id !== id));
        setActionMsg("تم حذف الطلب بنجاح");
        setTimeout(() => setActionMsg(""), 3000);
      }
    } catch {
      alert("تعذر حذف الطلب");
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!leads.length) return;
    const headers = [
      "الرقم المرجعي",
      "الاسم",
      "رقم الجوال",
      "النشاط",
      "الباقة",
      "نوع الخدمة",
      "السعر (ر.س)",
      "موعد التنفيذ",
      "وسيلة التواصل",
      "الحالة",
      "تاريخ الطلب",
    ];
    const rows = leads.map((l) => [
      l.reference,
      `"${l.name}"`,
      `"${l.phone}"`,
      `"${l.business || ""}"`,
      `"${l.packageName}"`,
      `"${l.serviceType === "store" ? "متجر إلكتروني" : "موقع تعريفي"}"`,
      `"${l.price || 0}"`,
      `"${l.timeline}"`,
      `"${l.contactMethod}"`,
      `"${l.status}"`,
      new Date(l.createdAt).toLocaleDateString("ar-SA"),
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rowad_leads_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "new":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">جديد ⏳</span>;
      case "contacted":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">تم التواصل 📞</span>;
      case "interested":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-[#56138A]">مهتم ⭐</span>;
      case "won":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">تم البيع ✅</span>;
      case "not_interested":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700">غير مهتم ✕</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700">{status}</span>;
    }
  };

  // If not authenticated -> Login Screen
  if (isAuthenticated === false) {
    return (
      <main className="min-h-screen bg-[#FAF9FC] flex flex-col items-center justify-center p-4 selection:bg-[#56138A] selection:text-white">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#ECE8F2] shadow-xl p-8 text-center relative overflow-hidden">
          <div className="w-20 h-20 relative mx-auto mb-4">
            <Image src={siteConfig.logo} alt="Logo" fill className="object-contain" priority />
          </div>

          <h1 className="text-xl font-black text-[#15101E]">لوحة تحكم إدارة الطلبات</h1>
          <p className="text-xs text-[#6B7280] mt-1">مؤسسة رواد الرقمية للدعاية والإعلان — المدينة المنورة</p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4 text-right">
            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#15101E] mb-1.5">كلمة مرور الإدارة</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور..."
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF9FC] border border-[#D5CBE3] focus:border-[#56138A] focus:outline-none focus:ring-2 focus:ring-[#56138A]/10 text-sm text-[#15101E]"
                />
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#56138A] to-[#320853] hover:from-[#430B6E] hover:to-[#200435] shadow-md transition-all disabled:opacity-70"
            >
              {authLoading ? "جارٍ التحقق..." : "تسجيل الدخول إلى اللوحة"}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-[#6B7280]">
            <Link href="/" className="hover:text-[#56138A] flex items-center gap-1 font-semibold">
              <span>← العودة إلى صفحة الموقع</span>
            </Link>
            <span>رواد الرقمية v1.0</span>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF9FC] text-[#15101E] selection:bg-[#56138A] selection:text-white pb-20">
      {/* Top Navbar */}
      <header className="print:hidden bg-white border-b border-[#ECE8F2] sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 flex-shrink-0">
              <Image src={siteConfig.logo} alt="Logo" fill className="object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-[#15101E]">لوحة متابعة الطلبات</h1>
                {dbConnected === true && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>MongoDB Atlas متصل</span>
                  </span>
                )}
                {dbConnected === false && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                    <span>تعذر الاتصال بقاعدة البيانات</span>
                  </span>
                )}
                {dbConnected === null && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF2DC] text-[#966F13] border border-[#E9D6A0]">
                    جاري التحقق...
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#6B7280]">مؤسسة رواد الرقمية — المدينة المنورة</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {pushSupported && (
              <>
                {pushSubscribed ? (
                  <button
                    type="button"
                    onClick={handleTestPushNotification}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                    title="الإشعارات مفعلة — اضغط لتجربة الصوت والإشعار"
                  >
                    <BellRing className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="hidden sm:inline">تجربة الإشعار</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleEnablePushNotifications}
                    disabled={pushLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#56138A] hover:bg-[#430D6D] transition-colors disabled:opacity-60"
                    title="تفعيل إشعارات العملاء الجدد بالصوت والشارة"
                  >
                    {pushPermission === "denied" ? (
                      <BellOff className="w-3.5 h-3.5" />
                    ) : (
                      <Bell className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {pushLoading ? "جاري التفعيل..." : "تفعيل الإشعارات"}
                    </span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={handleInstallAdminApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#320853] bg-[#FAF2DC] hover:bg-[#F5E7BE] border border-[#E9D6A0] transition-colors"
              title="تثبيت لوحة التحكم كتطبيق على الجوال"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#C99726]" />
              <span className="hidden sm:inline">تثبيت كتطبيق</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-[#56138A] bg-[#F5EEFA] hover:bg-[#EBDCF7] transition-colors"
            >
              <span>معاينة صفحة الموقع</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <button
              onClick={fetchLeads}
              disabled={loadingLeads}
              className="p-2 rounded-xl border border-[#ECE8F2] hover:bg-slate-50 text-[#56138A] transition-colors"
              title="تحديث البيانات"
            >
              <RefreshCw className={`w-4 h-4 ${loadingLeads ? "animate-spin" : ""}`} />
            </button>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">تسجيل الخروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 print:p-0 print:max-w-none">
        {/* Section Switcher Tabs */}
        <div className="print:hidden mb-5 flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-[#ECE8F2] w-fit shadow-xs">
          <button
            onClick={() => setActiveTab("leads")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "leads"
                ? "bg-[#56138A] text-white shadow-xs"
                : "text-[#4B5563] hover:bg-[#FAF9FC]"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>الطلبات والعملاء ({metrics.total})</span>
          </button>
          <button
            onClick={() => setActiveTab("packages")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "packages"
                ? "bg-[#56138A] text-white shadow-xs"
                : "text-[#4B5563] hover:bg-[#FAF9FC]"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>إدارة الباقات والأسعار</span>
          </button>
          <button
            onClick={() => setActiveTab("content")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "content"
                ? "bg-[#56138A] text-white shadow-xs"
                : "text-[#4B5563] hover:bg-[#FAF9FC]"
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>إعدادات الموقع والمحتوى</span>
          </button>
          <button
            onClick={() => setActiveTab("chat_logs")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "chat_logs"
                ? "bg-[#56138A] text-white shadow-xs"
                : "text-[#4B5563] hover:bg-[#FAF9FC]"
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>محادثات رقمنة</span>
          </button>
          <button
            onClick={() => setActiveTab("finance")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "finance"
                ? "bg-[#56138A] text-white shadow-xs"
                : "text-[#4B5563] hover:bg-[#FAF9FC]"
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>المحاسب المالي</span>
          </button>
          <button
            onClick={() => setActiveTab("contracts")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "contracts"
                ? "bg-[#56138A] text-white shadow-xs"
                : "text-[#4B5563] hover:bg-[#FAF9FC]"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>العقود والفواتير وعروض الأسعار</span>
          </button>
        </div>

        {/* Flash Message */}
        {pushSupported && !pushSubscribed && pushPermission !== "denied" && (
          <div className="print:hidden mb-4 p-3.5 rounded-2xl bg-[#F5EEFA] border border-[#DFC7F2] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-bold text-[#320853]">
              <Volume2 className="w-4 h-4 text-[#56138A] shrink-0" />
              <span>
                فعّل إشعارات الجوال ليصلك تنبيه صوتي فوري ويظهر عدد العملاء الجدد على أيقونة التطبيق عند تسجيل أي عميل.
              </span>
            </div>
            <button
              type="button"
              onClick={handleEnablePushNotifications}
              disabled={pushLoading}
              className="px-3.5 py-1.5 rounded-xl bg-[#56138A] hover:bg-[#430D6D] text-white text-xs font-bold transition-colors disabled:opacity-60"
            >
              {pushLoading ? "جاري التفعيل..." : "تفعيل الإشعارات الآن"}
            </button>
          </div>
        )}
        {installHint && (
          <div className="print:hidden mb-4 p-3 rounded-xl bg-[#FAF2DC] border border-[#E9D6A0] text-[#684605] text-xs font-bold">
            {installHint}
          </div>
        )}
        {actionMsg && (
          <div className="print:hidden mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{actionMsg}</span>
          </div>
        )}

        {activeTab === "packages" ? (
          <PackageManager
            onNotify={(msg) => {
              setActionMsg(msg);
              setTimeout(() => setActionMsg(""), 3500);
            }}
          />
        ) : activeTab === "content" ? (
          <SiteContentManager
            onNotify={(msg) => {
              setActionMsg(msg);
              setTimeout(() => setActionMsg(""), 3500);
            }}
          />
        ) : activeTab === "chat_logs" ? (
          <ChatLogsManager />
        ) : activeTab === "finance" ? (
          <FinanceManager
            leads={leads}
            onNotify={(msg) => {
              setActionMsg(msg);
              setTimeout(() => setActionMsg(""), 3500);
            }}
          />
        ) : activeTab === "contracts" ? (
          <ContractInvoiceManager leads={leads} />
        ) : (
          <>

        {/* Database / Fetch Error Message */}
        {fetchError && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{fetchError}</span>
            </div>
            <button
              onClick={fetchLeads}
              className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition-colors shadow-xs"
            >
              إعادة المحاولة ↻
            </button>
          </div>
        )}

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-6">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#ECE8F2] shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs text-[#6B7280] font-semibold">إجمالي الطلبات</p>
              <h3 className="text-2xl font-black text-[#15101E] mt-1">{metrics.total}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#F5EEFA] text-[#56138A] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#ECE8F2] shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs text-[#6B7280] font-semibold">طلبات جديدة</p>
              <h3 className="text-2xl font-black text-amber-600 mt-1">{metrics.new}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#ECE8F2] shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs text-[#6B7280] font-semibold">تم التواصل</p>
              <h3 className="text-2xl font-black text-blue-600 mt-1">{metrics.contacted}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#ECE8F2] shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs text-[#6B7280] font-semibold">مبيعات مكتملة</p>
              <h3 className="text-2xl font-black text-emerald-600 mt-1">{metrics.won}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Filters and Actions Bar */}
        <div className="bg-white p-4 rounded-2xl border border-[#ECE8F2] shadow-xs mb-5 flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search */}
          <div className="relative w-full md:w-80">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchLeads()}
              placeholder="ابحث بالاسم، الجوال، أو الرقم المرجعي..."
              className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-[#FAF9FC] border border-[#D5CBE3] text-xs text-[#15101E] focus:outline-none focus:border-[#56138A]"
            />
            <Search className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          </div>

          {/* Status Tabs & Export */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#FAF9FC] border border-[#D5CBE3] text-xs font-bold text-[#15101E]"
            >
              <option value="all">جميع الحالات</option>
              <option value="new">الطلبات الجديدة</option>
              <option value="contacted">تم التواصل</option>
              <option value="interested">مهتم</option>
              <option value="won">تم البيع</option>
              <option value="not_interested">غير مهتم</option>
            </select>

            <button
              type="button"
              onClick={() => setAddLeadOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#56138A] hover:bg-[#430B6E] shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة عميل يدوياً</span>
            </button>

            <button
              onClick={exportToCSV}
              disabled={!leads.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#14532D] bg-[#DCFCE7] hover:bg-[#BBF7D0] border border-[#86EFAC] transition-colors disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تصدير Excel (CSV)</span>
            </button>
          </div>
        </div>

        {/* Leads Table */}
        <div className="bg-white rounded-2xl border border-[#ECE8F2] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#FAF9FC] border-b border-[#ECE8F2] text-[#6B7280] font-bold">
                <tr>
                  <th className="p-3.5">الرقم المرجعي</th>
                  <th className="p-3.5">العميل</th>
                  <th className="p-3.5">رقم الجوال</th>
                  <th className="p-3.5">الباقة المطلوبة</th>
                  <th className="p-3.5">الموعد والتواصل</th>
                  <th className="p-3.5">حالة الطلب</th>
                  <th className="p-3.5">التاريخ</th>
                  <th className="p-3.5 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8F2]">
                {loadingLeads && leads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-16 text-[#56138A]">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <RefreshCw className="w-6 h-6 animate-spin text-[#56138A]" />
                        <span className="text-xs font-bold text-[#56138A]">جارٍ تحميل وتحديث الطلبات من MongoDB Atlas...</span>
                      </div>
                    </td>
                  </tr>
                ) : leads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-gray-400">
                      لا توجد طلبات مسجلة حالياً.
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => {
                    const cleanPhone = lead.phone.replace(/[^0-9]/g, "");
                    const whatsappLink = `https://wa.me/966${cleanPhone.startsWith("0") ? cleanPhone.slice(1) : cleanPhone}`;

                    return (
                      <tr key={lead._id} className="hover:bg-[#FAF9FC]/80 transition-colors">
                        <td className="p-3.5 font-mono font-bold text-[#56138A]">
                          {lead.reference}
                        </td>

                        <td className="p-3.5">
                          <p className="font-bold text-[#15101E]">{lead.name}</p>
                          <p className="text-[11px] text-[#6B7280]">{lead.business || "نشاط غير محدد"}</p>
                        </td>

                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-gray-800" dir="ltr">{lead.phone}</span>
                            <a
                              href={`tel:${lead.phone}`}
                              className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[#56138A]"
                              title="اتصال هاتفي"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={whatsappLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-600"
                              title="محادثة واتساب"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-[#15101E]">{lead.packageName}</span>
                              {lead.serviceType === "store" ? (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  متجر إلكتروني 🛒
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-[#56138A] border border-purple-200">
                                  موقع تعريفي 🌐
                                </span>
                              )}
                            </div>
                            {lead.price ? (
                              <span className="text-[11px] font-black text-[#56138A]">
                                {lead.price.toLocaleString("ar-SA")} ر.س
                              </span>
                            ) : null}
                          </div>
                        </td>

                        <td className="p-3.5">
                          <p className="text-gray-700">{lead.timeline}</p>
                          <p className="text-[11px] text-gray-500">عبر: {lead.contactMethod}</p>
                        </td>

                        <td className="p-3.5">
                          <select
                            value={lead.status}
                            onChange={(e) => handleUpdateStatus(lead._id, e.target.value)}
                            className="text-xs font-bold rounded-lg border border-gray-200 bg-white px-2 py-1 focus:outline-none focus:border-[#56138A]"
                          >
                            <option value="new">جديد ⏳</option>
                            <option value="contacted">تم التواصل 📞</option>
                            <option value="interested">مهتم ⭐</option>
                            <option value="won">تم البيع ✅</option>
                            <option value="not_interested">غير مهتم ✕</option>
                          </select>
                        </td>

                        <td className="p-3.5 text-gray-500 whitespace-nowrap">
                          {new Date(lead.createdAt).toLocaleDateString("ar-SA", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>

                        <td className="p-3.5 text-center">
                          <button
                            onClick={() => handleDeleteLead(lead._id, lead.name)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                            title="حذف الطلب"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Manual Add Lead Modal */}
        {addLeadOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleCreateManualLead}
              className="bg-white rounded-3xl border border-[#ECE8F2] w-full max-w-lg p-6 space-y-4 shadow-2xl"
              dir="rtl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#ECE8F2]">
                <h3 className="text-base font-black text-[#15101E]">
                  إضافة عميل / طلب جديد يدوياً
                </h3>
                <button
                  type="button"
                  onClick={() => setAddLeadOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">اسم العميل *</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: أ. محمد العتيبي"
                      value={newLead.name}
                      onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">رقم الجوال *</label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      placeholder="05xxxxxxxx"
                      value={newLead.phone}
                      onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">نوع الخدمة المطلوبة *</label>
                    <select
                      value={newLead.serviceType}
                      onChange={(e) =>
                        handleServiceTypeChange(
                          e.target.value as "website" | "store" | "social"
                        )
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs font-bold bg-white"
                    >
                      <option value="website">موقع إلكتروني</option>
                      <option value="store">متجر إلكتروني</option>
                      <option value="social">تسويق وسوشيال ميديا</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">الباقة المطلوبة</label>
                    <select
                      value={newLead.packageId}
                      onChange={(e) => setNewLead({ ...newLead, packageId: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs bg-white"
                    >
                      {getAllPackages()
                        .filter((p) => p.serviceType === newLead.serviceType)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.price.toLocaleString("en-US")} ر.س)
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">النشاط التجاري</label>
                  <input
                    type="text"
                    placeholder="مثال: شركة مقاولات"
                    value={newLead.business}
                    onChange={(e) => setNewLead({ ...newLead, business: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">الحالة</label>
                    <select
                      value={newLead.status}
                      onChange={(e) => setNewLead({ ...newLead, status: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#D5CBE3] text-xs bg-white"
                    >
                      <option value="new">جديد</option>
                      <option value="contacted">تم التواصل</option>
                      <option value="interested">مهتم</option>
                      <option value="won">تم البيع</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">موعد التنفيذ</label>
                    <select
                      value={newLead.timeline}
                      onChange={(e) => setNewLead({ ...newLead, timeline: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#D5CBE3] text-xs bg-white"
                    >
                      <option value="فوراً">فوراً</option>
                      <option value="خلال أسبوع">خلال أسبوع</option>
                      <option value="مجرد استفسار">مجرد استفسار</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">التواصل</label>
                    <select
                      value={newLead.contactMethod}
                      onChange={(e) => setNewLead({ ...newLead, contactMethod: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#D5CBE3] text-xs bg-white"
                    >
                      <option value="واتساب">واتساب</option>
                      <option value="اتصال هاتفي">اتصال هاتفي</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">ملاحظات (اختياري)</label>
                  <input
                    type="text"
                    value={newLead.notes}
                    onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#ECE8F2] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddLeadOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#ECE8F2] text-xs font-bold text-gray-600"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingLead}
                  className="px-5 py-2 rounded-xl bg-[#56138A] hover:bg-[#430B6E] text-white text-xs font-bold disabled:opacity-60"
                >
                  {savingLead ? "جارٍ الحفظ..." : "حفظ العميل"}
                </button>
              </div>
            </form>
          </div>
        )}
          </>
        )}
      </div>
    </main>
  );
}

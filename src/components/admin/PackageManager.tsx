"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PricingPackage } from "@/config/site";
import {
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Star,
  RefreshCw,
  X,
  Save,
  Globe,
  ShoppingBag,
  Megaphone,
} from "lucide-react";

interface PackageFormState {
  id?: string;
  serviceType: "website" | "store" | "social";
  name: string;
  badge: string;
  isRecommended: boolean;
  price: string;
  originalPrice: string;
  currency: string;
  description: string;
  targetAudience: string;
  featuresText: string;
  pagesCount: string;
  deliveryDays: string;
  revisionRounds: string;
  supportDuration: string;
  isActive: boolean;
  sortOrder: string;
}

const emptyForm: PackageFormState = {
  serviceType: "website",
  name: "",
  badge: "",
  isRecommended: false,
  price: "1500",
  originalPrice: "",
  currency: "ريال",
  description: "",
  targetAudience: "",
  featuresText: "",
  pagesCount: "حتى 5 صفحات",
  deliveryDays: "3 - 5 أيام عمل",
  revisionRounds: "جولتان من التعديلات",
  supportDuration: "دعم فني لمدة 30 يوماً",
  isActive: true,
  sortOrder: "1",
};

interface PackageManagerProps {
  onNotify?: (msg: string) => void;
}

export function PackageManager({ onNotify }: PackageManagerProps) {
  const [packages, setPackages] = useState<PricingPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromDatabase, setFromDatabase] = useState<boolean>(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<PackageFormState>(emptyForm);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/packages?_t=${Date.now()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPackages(data.packages || []);
        setFromDatabase(Boolean(data.fromDatabase));
      } else {
        setError(data.message || "تعذر تحميل الباقات");
      }
    } catch {
      setError("خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const openCreateModal = (serviceType: "website" | "store" | "social" = "website") => {
    setIsEditing(false);
    setForm({
      ...emptyForm,
      serviceType,
      price: serviceType === "store" ? "2500" : "1500",
      sortOrder: String(
        packages.filter((p) => (p.serviceType || "website") === serviceType).length + 1
      ),
    });
    setModalOpen(true);
  };

  const openEditModal = (pkg: PricingPackage) => {
    setIsEditing(true);
    setForm({
      id: pkg.id,
      serviceType: pkg.serviceType || "website",
      name: pkg.name || "",
      badge: pkg.badge || "",
      isRecommended: Boolean(pkg.isRecommended),
      price: String(pkg.price ?? 0),
      originalPrice:
        pkg.originalPrice !== undefined && pkg.originalPrice !== null
          ? String(pkg.originalPrice)
          : "",
      currency: pkg.currency || "ريال",
      description: pkg.description || "",
      targetAudience: pkg.targetAudience || "",
      featuresText: (pkg.features || []).join("\n"),
      pagesCount: pkg.pagesCount || "",
      deliveryDays: pkg.deliveryDays || "",
      revisionRounds: pkg.revisionRounds || "",
      supportDuration: pkg.supportDuration || "",
      isActive: pkg.isActive !== false,
      sortOrder: String(pkg.sortOrder ?? 0),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const numericPrice = Number(form.price);
    if (isNaN(numericPrice) || numericPrice < 0) {
      setError("يرجى إدخال سعر صحيح");
      setSaving(false);
      return;
    }

    const numericOriginal = form.originalPrice.trim()
      ? Number(form.originalPrice)
      : null;
    if (numericOriginal !== null && (isNaN(numericOriginal) || numericOriginal < 0)) {
      setError("يرجى إدخال السعر قبل الخصم بشكل صحيح");
      setSaving(false);
      return;
    }

    const payload = {
      ...(isEditing && form.id ? { id: form.id } : {}),
      serviceType: form.serviceType,
      name: form.name.trim(),
      badge: form.badge.trim(),
      isRecommended: form.isRecommended,
      price: numericPrice,
      originalPrice: numericOriginal,
      currency: form.currency.trim() || "ريال",
      description: form.description.trim(),
      targetAudience: form.targetAudience.trim(),
      features: form.featuresText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      pagesCount: form.pagesCount.trim(),
      deliveryDays: form.deliveryDays.trim(),
      revisionRounds: form.revisionRounds.trim(),
      supportDuration: form.supportDuration.trim(),
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
    };

    try {
      const res = await fetch("/api/admin/packages", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setModalOpen(false);
        await fetchPackages();
        onNotify?.(isEditing ? "تم تحديث الباقة بنجاح ✅" : "تم إضافة الباقة الجديدة بنجاح ✅");
      } else {
        setError(data.message || "تعذر حفظ الباقة");
      }
    } catch {
      setError("خطأ في الاتصال بالخادم أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (
    pkg: PricingPackage,
    field: "isActive" | "isRecommended"
  ) => {
    const newValue =
      field === "isActive" ? pkg.isActive === false : !pkg.isRecommended;
    try {
      const res = await fetch("/api/admin/packages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pkg.id, [field]: newValue }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchPackages();
        onNotify?.("تم تحديث حالة الباقة ✅");
      } else {
        setError(data.message || "تعذر تحديث الباقة");
      }
    } catch {
      setError("خطأ في الاتصال بالخادم");
    }
  };

  const handleDelete = async (pkg: PricingPackage) => {
    if (!confirm(`هل أنت متأكد من حذف باقة "${pkg.name}"؟`)) return;
    try {
      const res = await fetch(
        `/api/admin/packages?id=${encodeURIComponent(pkg.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchPackages();
        onNotify?.("تم حذف الباقة بنجاح");
      } else {
        setError(data.message || "تعذر حذف الباقة");
      }
    } catch {
      setError("خطأ في الاتصال بالخادم");
    }
  };

  const websitePackages = packages.filter((p) => p.serviceType === "website" || !p.serviceType);
  const storePackages = packages.filter((p) => p.serviceType === "store");
  const socialPackages = packages.filter((p) => p.serviceType === "social");

  const renderPackageCard = (pkg: PricingPackage) => {
    const isActive = pkg.isActive !== false;
    const isStore = pkg.serviceType === "store";

    return (
      <div
        key={pkg.id}
        className={`rounded-2xl bg-white border p-5 flex flex-col justify-between transition-all shadow-xs ${
          !isActive
            ? "opacity-60 border-dashed border-gray-300"
            : pkg.isRecommended
            ? isStore
              ? "border-2 border-emerald-600"
              : "border-2 border-[#56138A]"
            : "border-[#ECE8F2]"
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-black text-[#15101E]">{pkg.name}</h3>
                {pkg.isRecommended && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF2DC] text-[#966F13] border border-[#E9D6A0]">
                    مرشحة
                  </span>
                )}
                {!isActive && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                    مخفية
                  </span>
                )}
              </div>
              {pkg.badge && (
                <p className="text-[11px] text-[#6B7280] mt-0.5">{pkg.badge}</p>
              )}
            </div>
            <span className="text-[10px] font-mono text-gray-400 bg-gray-50 px-2 py-0.5 rounded">
              #{pkg.sortOrder ?? 0}
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-3">
            <span
              className={`text-2xl font-black ${
                isStore ? "text-emerald-700" : "text-[#56138A]"
              }`}
            >
              {pkg.price.toLocaleString("en-US")}
            </span>
            <span className="text-xs font-bold text-[#15101E]">{pkg.currency}</span>
            {pkg.originalPrice && (
              <span className="text-xs text-gray-400 line-through">
                {pkg.originalPrice.toLocaleString("en-US")} {pkg.currency}
              </span>
            )}
          </div>

          <p className="text-xs text-[#4B5563] line-clamp-2 mb-3">
            {pkg.description || "بدون وصف"}
          </p>

          <div className="text-[11px] text-[#6B7280] space-y-1 mb-4">
            <p>• الصفحات: {pkg.pagesCount || "غير محدد"}</p>
            <p>• التنفيذ: {pkg.deliveryDays || "غير محدد"}</p>
            <p>• المميزات: {pkg.features?.length || 0} ميزة</p>
          </div>
        </div>

        <div className="pt-3 border-t border-[#ECE8F2] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => openEditModal(pkg)}
              disabled={!fromDatabase}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#F5EEFA] text-[#56138A] hover:bg-[#EBDCF7] disabled:opacity-50 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>تعديل</span>
            </button>

            <button
              onClick={() => handleQuickToggle(pkg, "isActive")}
              disabled={!fromDatabase}
              title={isActive ? "إخفاء من الموقع" : "إظهار في الموقع"}
              className="p-1.5 rounded-xl border border-[#ECE8F2] text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              {isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>

            <button
              onClick={() => handleQuickToggle(pkg, "isRecommended")}
              disabled={!fromDatabase}
              title="تمييز كباقة مرشحة"
              className={`p-1.5 rounded-xl border border-[#ECE8F2] disabled:opacity-50 transition-colors ${
                pkg.isRecommended
                  ? "bg-[#FAF2DC] text-[#C99726] border-[#E9D6A0]"
                  : "text-gray-400 hover:bg-gray-50"
              }`}
            >
              <Star className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => handleDelete(pkg)}
            disabled={!fromDatabase}
            title="حذف الباقة"
            className="p-1.5 rounded-xl text-red-500 hover:bg-red-50 disabled:opacity-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white rounded-2xl border border-[#ECE8F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-black text-[#15101E] flex items-center gap-2">
            <span>إدارة الباقات والأسعار</span>
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            عدّل الأسعار، المميزات، أو أضف باقات جديدة وتظهر مباشرة في صفحة الموقع.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={fetchPackages}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#ECE8F2] text-xs font-bold text-[#56138A] hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>تحديث</span>
          </button>

          <button
            onClick={() => openCreateModal("website")}
            disabled={!fromDatabase}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#56138A] hover:bg-[#430B6E] text-white text-xs font-bold shadow-xs disabled:opacity-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة باقة موقع</span>
          </button>

          <button
            onClick={() => openCreateModal("store")}
            disabled={!fromDatabase}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs disabled:opacity-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة باقة متجر</span>
          </button>

          <button
            onClick={() => openCreateModal("social")}
            disabled={!fromDatabase}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C99726] hover:bg-[#B3841E] text-white text-xs font-bold shadow-xs disabled:opacity-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة باقة سوشيال</span>
          </button>
        </div>
      </div>

      {!fromDatabase && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <span>
            قاعدة البيانات MongoDB غير متصلة حالياً، لذلك يتم عرض الباقات الافتراضية من الإعدادات. لتعديل وحفظ الباقات من اللوحة، تأكد من ضبط متغير <code>MONGODB_URI</code>.
          </span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Website Packages */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#56138A]" />
          <h3 className="text-sm font-black text-[#15101E]">
            باقات المواقع التعريفية ({websitePackages.length})
          </h3>
        </div>
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-400 bg-white rounded-2xl border border-[#ECE8F2]">
            جاري تحميل الباقات...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {websitePackages.map(renderPackageCard)}
          </div>
        )}
      </section>

      {/* Store Packages */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-emerald-700" />
          <h3 className="text-sm font-black text-[#15101E]">
            باقات المتاجر الإلكترونية ({storePackages.length})
          </h3>
        </div>
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-400 bg-white rounded-2xl border border-[#ECE8F2]">
            جاري تحميل باقات المتاجر...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {storePackages.map(renderPackageCard)}
          </div>
        )}
      </section>

      {/* Social Media Packages */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-[#C99726]" />
          <h3 className="text-sm font-black text-[#15101E]">
            باقات التسويق الرقمي والسوشيال ميديا ({socialPackages.length})
          </h3>
        </div>
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-400 bg-white rounded-2xl border border-[#ECE8F2]">
            جاري تحميل باقات السوشيال...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {socialPackages.map(renderPackageCard)}
          </div>
        )}
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="bg-white rounded-3xl border border-[#ECE8F2] w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5"
            dir="rtl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#ECE8F2]">
              <h3 className="text-lg font-black text-[#15101E]">
                {isEditing ? `تعديل الباقة: ${form.name}` : "إضافة باقة جديدة"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#15101E] mb-1">
                    اسم الباقة *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="مثال: باقة الانطلاقة"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-sm focus:outline-none focus:border-[#56138A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#15101E] mb-1">
                    نوع الخدمة
                  </label>
                  <select
                    value={form.serviceType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        serviceType: e.target.value as "website" | "store" | "social",
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-sm bg-white focus:outline-none focus:border-[#56138A]"
                  >
                    <option value="website">موقع إلكتروني تعريفي</option>
                    <option value="store">متجر إلكتروني</option>
                    <option value="social">تسويق رقمي وسوشيال ميديا</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#15101E] mb-1">
                    السعر الحالي (ريال) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-sm focus:outline-none focus:border-[#56138A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#15101E] mb-1">
                    السعر قبل الخصم (اختياري)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.originalPrice}
                    onChange={(e) =>
                      setForm({ ...form, originalPrice: e.target.value })
                    }
                    placeholder="اتركه فارغاً إذا لا يوجد"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-sm focus:outline-none focus:border-[#56138A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#15101E] mb-1">
                    ترتيب العرض
                  </label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm({ ...form, sortOrder: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-sm focus:outline-none focus:border-[#56138A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#15101E] mb-1">
                    الشارة (Badge)
                  </label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="مثال: الخيار المرشح للمؤسسات"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-sm focus:outline-none focus:border-[#56138A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#15101E] mb-1">
                    الفئة المستهدفة
                  </label>
                  <input
                    type="text"
                    value={form.targetAudience}
                    onChange={(e) =>
                      setForm({ ...form, targetAudience: e.target.value })
                    }
                    placeholder="مثال: الشركات والمؤسسات"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-sm focus:outline-none focus:border-[#56138A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#15101E] mb-1">
                  الوصف المختصر
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-sm focus:outline-none focus:border-[#56138A]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#15101E] mb-1">
                    عدد الصفحات
                  </label>
                  <input
                    type="text"
                    value={form.pagesCount}
                    onChange={(e) =>
                      setForm({ ...form, pagesCount: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs focus:outline-none focus:border-[#56138A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#15101E] mb-1">
                    مدة التنفيذ
                  </label>
                  <input
                    type="text"
                    value={form.deliveryDays}
                    onChange={(e) =>
                      setForm({ ...form, deliveryDays: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs focus:outline-none focus:border-[#56138A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#15101E] mb-1">
                    التعديلات
                  </label>
                  <input
                    type="text"
                    value={form.revisionRounds}
                    onChange={(e) =>
                      setForm({ ...form, revisionRounds: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs focus:outline-none focus:border-[#56138A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#15101E] mb-1">
                    الدعم الفني
                  </label>
                  <input
                    type="text"
                    value={form.supportDuration}
                    onChange={(e) =>
                      setForm({ ...form, supportDuration: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs focus:outline-none focus:border-[#56138A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#15101E] mb-1">
                  المميزات (اكتب كل ميزة في سطر مستقل)
                </label>
                <textarea
                  rows={5}
                  value={form.featuresText}
                  onChange={(e) =>
                    setForm({ ...form, featuresText: e.target.value })
                  }
                  placeholder="دومين .com مجاناً لسنة كاملة&#10;استضافة سحابية سريعة وآمنة"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs leading-relaxed focus:outline-none focus:border-[#56138A]"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#15101E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm({ ...form, isActive: e.target.checked })
                    }
                    className="rounded border-gray-300 text-[#56138A] focus:ring-[#56138A]"
                  />
                  <span>مفعّلة وتظهر للعملاء</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#15101E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isRecommended}
                    onChange={(e) =>
                      setForm({ ...form, isRecommended: e.target.checked })
                    }
                    className="rounded border-gray-300 text-[#56138A] focus:ring-[#56138A]"
                  />
                  <span>تمييز كباقة مرشحة (Recommended)</span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#ECE8F2] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#ECE8F2] text-xs font-bold text-gray-600 hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#56138A] hover:bg-[#430B6E] text-white text-xs font-bold shadow-sm disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? "جارٍ الحفظ..." : "حفظ الباقة"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  DynamicSiteContent,
  DynamicPortfolioItem,
  getDefaultSiteContent,
} from "@/config/siteContentDefaults";
import {
  Save,
  RefreshCw,
  Plus,
  Trash2,
  Phone,
  Megaphone,
  Globe,
  HelpCircle,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";

interface SiteContentManagerProps {
  onNotify?: (msg: string) => void;
}

export function SiteContentManager({ onNotify }: SiteContentManagerProps) {
  const [content, setContent] = useState<DynamicSiteContent>(
    getDefaultSiteContent()
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fromDatabase, setFromDatabase] = useState(true);
  const [error, setError] = useState("");
  const [subTab, setSubTab] = useState<
    "general" | "promo" | "portfolio" | "faqs"
  >("general");

  const [newPortfolio, setNewPortfolio] = useState<DynamicPortfolioItem>({
    id: "",
    name: "",
    category: "company",
    categoryLabel: "شركات ومؤسسات",
    url: "https://",
    description: "",
    badge: "",
    location: "",
    isActive: true,
  });

  const fetchContent = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/site-content?_t=${Date.now()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.success && data.content) {
        setContent(data.content);
        setFromDatabase(Boolean(data.fromDatabase));
      } else {
        setError(data.message || "تعذر تحميل إعدادات الموقع");
      }
    } catch {
      setError("خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/site-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onNotify?.("تم حفظ جميع إعدادات الموقع بنجاح");
      } else {
        setError(data.message || "تعذر حفظ الإعدادات");
      }
    } catch {
      setError("خطأ في الاتصال بالخادم أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const handleAddPortfolio = () => {
    if (!newPortfolio.name.trim() || !newPortfolio.url.trim()) return;
    const item: DynamicPortfolioItem = {
      ...newPortfolio,
      id: `site-${Date.now().toString(36)}`,
      isActive: true,
    };
    setContent((prev) => ({
      ...prev,
      portfolio: [item, ...prev.portfolio],
    }));
    setNewPortfolio({
      id: "",
      name: "",
      category: "company",
      categoryLabel: "شركات ومؤسسات",
      url: "https://",
      description: "",
      badge: "",
      location: "",
      isActive: true,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl border border-[#ECE8F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-black text-[#15101E]">
            التحكم الكامل في محتوى وإعلانات الموقع
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            عدّل أرقام التواصل، الهيرو، الشريط الإعلاني، الأعمال المنفذة، والأسئلة الشائعة ثم اضغط حفظ.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchContent}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#ECE8F2] text-xs font-bold text-[#56138A] hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>تحديث</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !fromDatabase}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#56138A] hover:bg-[#430B6E] text-white text-xs font-bold shadow-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "جارٍ الحفظ..." : "حفظ جميع التعديلات"}</span>
          </button>
        </div>
      </div>

      {!fromDatabase && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <span>
            قاعدة البيانات MongoDB غير متصلة حالياً. لحفظ التعديلات من اللوحة، تأكد من ضبط <code>MONGODB_URI</code>.
          </span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "general", label: "التواصل والهيرو", icon: Phone },
          { id: "promo", label: "الإعلانات والعروض", icon: Megaphone },
          {
            id: "portfolio",
            label: `الأعمال المنفذة (${content.portfolio.length})`,
            icon: Globe,
          },
          {
            id: "faqs",
            label: `الأسئلة الشائعة (${content.faqs.length})`,
            icon: HelpCircle,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as any)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
              subTab === t.id
                ? "bg-[#56138A] text-white border-[#56138A]"
                : "bg-white text-[#4B5563] border-[#ECE8F2] hover:bg-[#FAF9FC]"
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Sub-Tab 1: General & Hero */}
      {subTab === "general" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-4">
            <h3 className="text-sm font-black text-[#15101E]">بيانات التواصل والمقر</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold mb-1">رقم الهاتف (للاتصال)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={content.contact.phone}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      contact: { ...content.contact, phone: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">رقم الهاتف (للعرض)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={content.contact.phoneFormatted}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      contact: { ...content.contact, phoneFormatted: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">رقم الواتساب</label>
                <input
                  type="text"
                  dir="ltr"
                  value={content.contact.whatsapp}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      contact: { ...content.contact, whatsapp: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">المدينة</label>
                <input
                  type="text"
                  value={content.contact.city}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      contact: { ...content.contact, city: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-4">
            <h3 className="text-sm font-black text-[#15101E]">نصوص الواجهة الرئيسية (Hero)</h3>
            <div>
              <label className="block text-[11px] font-bold mb-1">الشارة العلوية</label>
              <input
                type="text"
                value={content.hero.badgeText}
                onChange={(e) =>
                  setContent({
                    ...content,
                    hero: { ...content.hero, badgeText: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">العنوان الرئيسي</label>
              <input
                type="text"
                value={content.hero.headlinePrefix}
                onChange={(e) =>
                  setContent({
                    ...content,
                    hero: { ...content.hero, headlinePrefix: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">النص التعريفي الداعم</label>
              <textarea
                rows={3}
                value={content.hero.supportingText}
                onChange={(e) =>
                  setContent({
                    ...content,
                    hero: { ...content.hero, supportingText: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Promo & Ads */}
      {subTab === "promo" && (
        <div className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-5">
          <div className="flex flex-wrap gap-6 pb-4 border-b border-[#ECE8F2]">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={content.promo.showTopBar}
                onChange={(e) =>
                  setContent({
                    ...content,
                    promo: { ...content.promo, showTopBar: e.target.checked },
                  })
                }
              />
              <span>إظهار الشريط الإعلاني المتحرك أعلى الصفحة</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={content.promo.showSpotlightPopup}
                onChange={(e) =>
                  setContent({
                    ...content,
                    promo: {
                      ...content.promo,
                      showSpotlightPopup: e.target.checked,
                    },
                  })
                }
              />
              <span>إظهار بطاقة الإعلان المنبثقة (Nano Banana Ad)</span>
            </label>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#15101E]">رسائل الشريط الإعلاني</h3>
              <button
                type="button"
                onClick={() =>
                  setContent({
                    ...content,
                    promo: {
                      ...content.promo,
                      topBarMessages: [
                        ...content.promo.topBarMessages,
                        {
                          badge: "عرض",
                          text: "",
                          cta: "عرض الباقات",
                          action: "pricing",
                        },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5EEFA] text-[#56138A] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة إعلان</span>
              </button>
            </div>

            {content.promo.topBarMessages.map((msg, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl bg-[#FAF9FC] border border-[#ECE8F2]"
              >
                <input
                  type="text"
                  placeholder="الشارة"
                  value={msg.badge}
                  onChange={(e) => {
                    const next = [...content.promo.topBarMessages];
                    next[idx] = { ...next[idx], badge: e.target.value };
                    setContent({
                      ...content,
                      promo: { ...content.promo, topBarMessages: next },
                    });
                  }}
                  className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-[#D5CBE3] text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="نص الإعلان"
                  value={msg.text}
                  onChange={(e) => {
                    const next = [...content.promo.topBarMessages];
                    next[idx] = { ...next[idx], text: e.target.value };
                    setContent({
                      ...content,
                      promo: { ...content.promo, topBarMessages: next },
                    });
                  }}
                  className="sm:col-span-5 px-2.5 py-2 rounded-lg border border-[#D5CBE3] text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="نص الزر"
                  value={msg.cta}
                  onChange={(e) => {
                    const next = [...content.promo.topBarMessages];
                    next[idx] = { ...next[idx], cta: e.target.value };
                    setContent({
                      ...content,
                      promo: { ...content.promo, topBarMessages: next },
                    });
                  }}
                  className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-[#D5CBE3] text-xs bg-white"
                />
                <select
                  value={msg.action}
                  onChange={(e) => {
                    const next = [...content.promo.topBarMessages];
                    next[idx] = { ...next[idx], action: e.target.value as any };
                    setContent({
                      ...content,
                      promo: { ...content.promo, topBarMessages: next },
                    });
                  }}
                  className="sm:col-span-2 px-2 py-2 rounded-lg border border-[#D5CBE3] text-xs bg-white"
                >
                  <option value="raqmana">فتح رقمنة</option>
                  <option value="pricing">باقات المواقع</option>
                  <option value="store-pricing">باقات المتاجر</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const next = content.promo.topBarMessages.filter(
                      (_, i) => i !== idx
                    );
                    setContent({
                      ...content,
                      promo: { ...content.promo, topBarMessages: next },
                    });
                  }}
                  className="sm:col-span-1 flex items-center justify-center p-2 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Portfolio */}
      {subTab === "portfolio" && (
        <div className="space-y-5">
          {/* Add New Portfolio Form */}
          <div className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-3">
            <h3 className="text-sm font-black text-[#15101E]">إضافة موقع أو متجر جديد لقائمة الأعمال</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="اسم المشروع *"
                value={newPortfolio.name}
                onChange={(e) =>
                  setNewPortfolio({ ...newPortfolio, name: e.target.value })
                }
                className="px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
              />
              <input
                type="url"
                dir="ltr"
                placeholder="https://example.com *"
                value={newPortfolio.url}
                onChange={(e) =>
                  setNewPortfolio({ ...newPortfolio, url: e.target.value })
                }
                className="px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
              />
              <select
                value={newPortfolio.category}
                onChange={(e) =>
                  setNewPortfolio({
                    ...newPortfolio,
                    category: e.target.value as any,
                  })
                }
                className="px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs bg-white"
              >
                <option value="company">شركات ومقاولات</option>
                <option value="ecommerce">متاجر إلكترونية</option>
                <option value="medical_legal">عيادات ومحاماة</option>
                <option value="industry">مصانع ومياه</option>
              </select>
              <input
                type="text"
                placeholder="التصنيف الظاهر (مثال: متجر عطور)"
                value={newPortfolio.categoryLabel}
                onChange={(e) =>
                  setNewPortfolio({
                    ...newPortfolio,
                    categoryLabel: e.target.value,
                  })
                }
                className="px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="الوصف المختصر"
                value={newPortfolio.description}
                onChange={(e) =>
                  setNewPortfolio({ ...newPortfolio, description: e.target.value })
                }
                className="sm:col-span-3 px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
              />
              <button
                type="button"
                onClick={handleAddPortfolio}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#56138A] text-white text-xs font-bold hover:bg-[#430B6E]"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة للقائمة</span>
              </button>
            </div>
          </div>

          {/* Portfolio Items List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {content.portfolio.map((item, idx) => (
              <div
                key={item.id || idx}
                className={`bg-white rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                  item.isActive === false ? "opacity-55 border-dashed" : "border-[#ECE8F2]"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-black text-[#15101E] truncate">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-[#56138A] truncate" dir="ltr">
                    {item.url}
                  </p>
                  <p className="text-[10px] text-[#6B7280] truncate">
                    {item.categoryLabel}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...content.portfolio];
                      next[idx] = {
                        ...next[idx],
                        isActive: next[idx].isActive === false,
                      };
                      setContent({ ...content, portfolio: next });
                    }}
                    className="p-1.5 rounded-lg border border-[#ECE8F2] text-gray-600 hover:bg-gray-50"
                    title="إظهار / إخفاء"
                  >
                    {item.isActive === false ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setContent({
                        ...content,
                        portfolio: content.portfolio.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-Tab 4: FAQs */}
      {subTab === "faqs" && (
        <div className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#15101E]">الأسئلة الشائعة</h3>
            <button
              type="button"
              onClick={() =>
                setContent({
                  ...content,
                  faqs: [...content.faqs, { question: "", answer: "" }],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5EEFA] text-[#56138A] text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة سؤال</span>
            </button>
          </div>

          <div className="space-y-3">
            {content.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="السؤال"
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...content.faqs];
                      next[idx] = { ...next[idx], question: e.target.value };
                      setContent({ ...content, faqs: next });
                    }}
                    className="flex-1 px-3 py-2 rounded-lg border border-[#D5CBE3] text-xs font-bold bg-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setContent({
                        ...content,
                        faqs: content.faqs.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  placeholder="الإجابة"
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...content.faqs];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    setContent({ ...content, faqs: next });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#D5CBE3] text-xs bg-white"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React from "react";
import { motion } from "framer-motion";
import { Server, Globe2, Bot, ArrowLeft, ShieldCheck } from "lucide-react";

interface PackageHighlightsCardsProps {
  variant: "website" | "store";
}

export function PackageHighlightsCards({ variant }: PackageHighlightsCardsProps) {
  const isStore = variant === "store";

  const handleOpenRaqmana = () => {
    window.dispatchEvent(new CustomEvent("rowad:openRaqmana"));
  };

  return (
    <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
      {/* Card 1: Hostinger Ownership & 500 SAR Renewal */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.35, delay: 0 }}
        whileHover={{ y: -4 }}
        className={`rounded-2xl bg-white border p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between ${
          isStore
            ? "border-emerald-200/80 hover:border-emerald-400"
            : "border-[#ECE8F2] hover:border-[#56138A]/40"
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isStore
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-[#F5EEFA] text-[#56138A]"
              }`}
            >
              <Server className="w-5 h-5" />
            </div>
            <span
              className={`text-[10px] font-black px-2.5 py-1 rounded-full ${
                isStore
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-[#F5EEFA] text-[#56138A] border border-[#E4D1F5]"
              }`}
            >
              {isStore ? "مشمول في كل الباقات" : "الباقة 2 و 3"}
            </span>
          </div>

          <h4 className="text-sm font-black text-[#15101E] mb-1.5">
            {isStore
              ? "استضافة Hostinger مجاناً عامين"
              : "استلام استضافة Hostinger بإيميلك"}
          </h4>

          <p className="text-xs text-[#4B5563] leading-relaxed">
            {isStore
              ? "كل باقات المتاجر تشمل دومين واستضافة Hostinger مجاناً لمدة عامين خاصة بك وبإيميلك بالكامل."
              : "في الباقة الثانية والثالثة تستلم دومين واستضافة Hostinger خاصة بك وبإيميلك (الأولى تشمل عامين، والثانية والثالثة 3 سنوات)."}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px]">
          <span className="text-[#6B7280] font-medium flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>التجديد بعد عامين:</span>
          </span>
          <span className="font-black text-[#15101E] bg-[#FAF9FC] px-2 py-0.5 rounded-md border border-gray-200">
            500 ريال / سنوياً
          </span>
        </div>
      </motion.div>

      {/* Card 2: Saudi Domain .SA */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.35, delay: 0.08 }}
        whileHover={{ y: -4 }}
        className="rounded-2xl bg-[#FCF8EE] border border-[#E9D6A0] hover:border-[#C99726] p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#C99726] border border-[#E9D6A0] flex items-center justify-center">
              <Globe2 className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-white text-[#966F13] border border-[#E9D6A0]">
              نطاق سعودي رسمي .SA
            </span>
          </div>

          <h4 className="text-sm font-black text-[#684605] mb-1.5">
            خيار الدومين السعودي (.SA)
          </h4>

          <p className="text-xs text-[#875D0D] leading-relaxed">
            هل تفضّل نطاقاً سعودياً رسمياً ينتهي بـ <strong>.sa</strong>؟ نوفره
            لك مع كامل إجراءات التسجيل والتوثيق الرسمية.
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-[#E9D6A0]/60 flex items-center justify-between gap-2 text-[11px]">
          <span className="font-black text-[#684605] bg-white px-2.5 py-1 rounded-lg border border-[#E9D6A0]">
            +200 ريال تكلفة إضافية
          </span>
          <span className="font-bold text-[#875D0D] bg-white/70 px-2.5 py-1 rounded-lg">
            +3 أيام عمل
          </span>
        </div>
      </motion.div>

      {/* Card 3: Raqmana AI Chatbot */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.35, delay: 0.16 }}
        whileHover={{ y: -4 }}
        className="rounded-2xl bg-gradient-to-br from-[#320853] via-[#480F75] to-[#56138A] text-white p-5 shadow-md hover:shadow-xl transition-shadow flex flex-col justify-between relative overflow-hidden"
      >
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 text-[#F5D47A] flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-[#F5D47A] text-[#320853]">
              شهر مجاناً (الباقة 2 و 3)
            </span>
          </div>

          <h4 className="text-sm font-black text-white mb-1.5">
            شات بوت «رقمنة» الاحترافي
          </h4>

          <p className="text-xs text-purple-100 leading-relaxed">
            أحد منتجات رواد الرقمية: يرد على عملائك 24/7 بأسلوب بشري تفاعلي.
            مشمول <strong>مجاناً لمدة شهر</strong>، وبعدها الاشتراك الاختياري{" "}
            <strong className="text-[#F5D47A]">500 ريال سنوياً</strong>.
          </p>
        </div>

        <div className="relative z-10 mt-4 pt-3 border-t border-white/15 flex items-center justify-between">
          <span className="text-[10px] text-purple-200 font-medium">
            جرّبه الآن مباشرة:
          </span>
          <button
            type="button"
            onClick={handleOpenRaqmana}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-[#320853] hover:bg-[#F5D47A] text-[11px] font-black transition-colors cursor-pointer"
          >
            <span>تحدث مع رقمنة</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, X, Layers, ArrowLeft, Server, CheckCircle2 } from "lucide-react";
import { usePackages } from "@/components/landing/PackagesContext";

export function ClarificationToast() {
  const { minWebsitePrice, minStorePrice, siteContent } = usePackages();
  const [isVisible, setIsVisible] = useState(false);
  const [progress, setProgress] = useState(100);
  const timerAppearRef = useRef<NodeJS.Timeout | null>(null);
  const timerDismissRef = useRef<NodeJS.Timeout | null>(null);
  const intervalProgressRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const seen = sessionStorage.getItem("rowad_promo_spotlight_seen");
        if (seen === "true") return;
      }
    } catch {
      // ignore
    }

    timerAppearRef.current = setTimeout(() => {
      setIsVisible(true);
      setProgress(100);

      const durationMs = 10000;
      const stepMs = 100;
      const totalSteps = durationMs / stepMs;
      let currentStep = 0;

      intervalProgressRef.current = setInterval(() => {
        currentStep += 1;
        const remaining = Math.max(0, 100 - (currentStep / totalSteps) * 100);
        setProgress(remaining);
      }, stepMs);

      timerDismissRef.current = setTimeout(() => {
        handleDismiss();
      }, durationMs);
    }, 4500);

    return () => {
      if (timerAppearRef.current) clearTimeout(timerAppearRef.current);
      if (timerDismissRef.current) clearTimeout(timerDismissRef.current);
      if (intervalProgressRef.current) clearInterval(intervalProgressRef.current);
    };
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    if (timerDismissRef.current) clearTimeout(timerDismissRef.current);
    if (intervalProgressRef.current) clearInterval(intervalProgressRef.current);
    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("rowad_promo_spotlight_seen", "true");
      }
    } catch {
      // ignore
    }
  };

  const handleTryRaqmana = () => {
    handleDismiss();
    window.dispatchEvent(new CustomEvent("rowad:openRaqmana"));
  };

  const handleViewPackages = () => {
    handleDismiss();
    const el = document.getElementById("pricing");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <AnimatePresence>
      {isVisible && siteContent.promo.showSpotlightPopup && (
        <motion.aside
          role="dialog"
          aria-label="عروض رواد الرقمية ومنتج رقمنة"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 w-[calc(100%-2rem)] sm:w-[400px] bg-white border border-[#E4D1F5] rounded-3xl shadow-[0_25px_60px_-15px_rgba(50,8,83,0.3)] overflow-hidden"
          dir="rtl"
        >
          {/* Progress Bar */}
          <div className="h-1 w-full bg-[#F5EEFA] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#56138A] via-[#C99726] to-[#F5D47A] transition-all duration-100 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Visual Ad Banner (Generated with Nano Banana) */}
          <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-[#320853]">
            <Image
              src="/images/promo-raqmana-ad.jpg"
              alt="عرض رواد الرقمية وشات بوت رقمنة"
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1A052B]/90 via-[#320853]/35 to-transparent" />

            {/* Close Button */}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="إغلاق الإعلان"
              className="absolute top-3 left-3 p-1.5 rounded-full bg-black/35 hover:bg-black/55 text-white backdrop-blur-xs transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Top Brand Badge */}
            <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5D47A] text-[#320853] text-[10px] font-black shadow-sm">
              <Bot className="w-3.5 h-3.5" />
              <span>عرض رواد الرقمية الحصري</span>
            </div>

            {/* Bottom Overlay Title */}
            <div className="absolute bottom-3 right-4 left-4 text-white">
              <p className="text-sm sm:text-base font-black leading-snug">
                شات بوت «رقمنة» + استضافة Hostinger بإيميلك
              </p>
              <p className="text-[11px] text-[#F5D47A] font-bold mt-0.5">
                شهر مجاناً لرقمنة • مواقع من {minWebsitePrice.toLocaleString("en-US")} ر.س • متاجر من {minStorePrice.toLocaleString("en-US")} ر.س
              </p>
            </div>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-5 space-y-3 text-right">
            {/* Ad Block 1: Raqmana */}
            <div className="p-3 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2]">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-black text-[#56138A] flex items-center gap-1.5">
                  <Bot className="w-4 h-4 text-[#56138A]" />
                  <span>شات بوت «رقمنة» الذكي (بشري التفاعل)</span>
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#FAF2DC] text-[#966F13] border border-[#E9D6A0]">
                  شهر مجاناً
                </span>
              </div>
              <p className="text-[11px] text-[#4B5563] leading-relaxed">
                مشمول مجاناً لمدة شهر في الباقة الثانية والثالثة، وبعد التجربة بـ{" "}
                <strong className="text-[#15101E]">500 ريال سنوياً</strong> فقط.
              </p>
            </div>

            {/* Ad Block 2: Packages & Hostinger */}
            <div className="p-3 rounded-2xl bg-[#FCF8EE] border border-[#E9D6A0]">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#684605] mb-1">
                <Server className="w-4 h-4 text-[#C99726]" />
                <span>باقات المواقع والمتاجر + استضافة Hostinger</span>
              </div>
              <ul className="text-[11px] text-[#875D0D] space-y-1">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span>
                    مواقع تبدأ من{" "}
                    <strong>{minWebsitePrice.toLocaleString("en-US")} ريال</strong>{" "}
                    • متاجر تبدأ من{" "}
                    <strong>{minStorePrice.toLocaleString("en-US")} ريال</strong>
                  </span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span>
                    دومين واستضافة Hostinger بإيميلك (مجاناً عامين للمتاجر)
                  </span>
                </li>
              </ul>
            </div>

            {/* Actions */}
            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={handleTryRaqmana}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#56138A] to-[#320853] hover:from-[#430B6E] hover:to-[#200435] text-white text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5 text-[#F5D47A]" />
                <span>جرّب رقمنة الآن</span>
              </button>

              <button
                type="button"
                onClick={handleViewPackages}
                className="inline-flex items-center justify-center gap-1 px-3.5 py-2.5 rounded-xl bg-[#F5EEFA] hover:bg-[#EBDCF7] text-[#56138A] text-xs font-bold transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>الباقات</span>
                <ArrowLeft className="w-3 h-3" />
              </button>
            </div>

            <div className="text-center pt-1">
              <span className="text-[10px] text-gray-400">
                يغلق تلقائياً خلال {Math.ceil((progress / 100) * 10)} ثوانٍ
              </span>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

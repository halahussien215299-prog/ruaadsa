"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { siteConfig } from "@/config/site";
import { usePackages } from "@/components/landing/PackagesContext";
import { trackContact } from "@/lib/metaPixel";
import { MessageCircle, ArrowLeft, FolderKanban, Bot, Layers, X } from "lucide-react";

export function Header() {
  const { minWebsitePrice, minStorePrice } = usePackages();
  const [isScrolled, setIsScrolled] = useState(false);
  const [promoIndex, setPromoIndex] = useState(0);
  const [promoDismissed, setPromoDismissed] = useState(false);

  const promoItems = [
    {
      badge: "جديد",
      text: "شات بوت «رقمنة» بأسلوب بشري — مجاناً لمدة شهر في الباقة 2 و 3 (ثم 500 ر.س/سنوياً)",
      cta: "جرّب رقمنة",
      action: "raqmana" as const,
    },
    {
      badge: "عرض خاص",
      text: `مواقع تبدأ من ${minWebsitePrice.toLocaleString("en-US")} ر.س ومتاجر من ${minStorePrice.toLocaleString("en-US")} ر.س مع استضافة Hostinger بإيميلك`,
      cta: "عرض الباقات",
      action: "pricing" as const,
    },
    {
      badge: "ميزة حصرية",
      text: "كل باقات المتاجر تشمل دومين واستضافة Hostinger مجاناً عامين — والتجديد 500 ر.س/سنوياً",
      cta: "باقات المتاجر",
      action: "store-pricing" as const,
    },
  ];

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (promoDismissed) return;
    const interval = setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % promoItems.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [promoDismissed, promoItems.length]);

  const handlePromoClick = (action: "raqmana" | "pricing" | "store-pricing") => {
    if (action === "raqmana") {
      window.dispatchEvent(new CustomEvent("rowad:openRaqmana"));
      return;
    }
    const el = document.getElementById(action);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const whatsappUrl = `https://wa.me/${siteConfig.contact.whatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
    siteConfig.whatsappMessages.heroCta
  )}`;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-md shadow-[0_2px_15px_rgba(86,19,138,0.06)] border-b border-[#ECE8F2]"
          : "bg-white/90 backdrop-blur-sm"
      }`}
    >
      {/* Top Rotating Promotional Bar */}
      {!promoDismissed && (
        <div className="bg-gradient-to-l from-[#320853] via-[#56138A] to-[#320853] text-white py-1.5 px-3 border-b border-white/10">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
            <div className="flex-1 flex items-center justify-center overflow-hidden min-h-[24px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={promoIndex}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-center justify-center gap-2 text-[11px] sm:text-xs font-medium text-center"
                >
                  <span className="hidden xs:inline-flex items-center px-2 py-0.5 rounded-full bg-[#F5D47A] text-[#320853] text-[10px] font-black flex-shrink-0">
                    {promoItems[promoIndex].badge}
                  </span>
                  <span className="truncate max-w-[230px] sm:max-w-none">
                    {promoItems[promoIndex].text}
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePromoClick(promoItems[promoIndex].action)}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-[#F5D47A] font-bold text-[10px] sm:text-[11px] flex-shrink-0 transition-colors cursor-pointer"
                  >
                    {promoItems[promoIndex].action === "raqmana" ? (
                      <Bot className="w-3 h-3" />
                    ) : (
                      <Layers className="w-3 h-3" />
                    )}
                    <span>{promoItems[promoIndex].cta}</span>
                  </button>
                </motion.div>
              </AnimatePresence>
            </div>
            <button
              type="button"
              onClick={() => setPromoDismissed(true)}
              aria-label="إخفاء الشريط الإعلاني"
              className="p-0.5 rounded hover:bg-white/15 text-purple-200 transition-colors flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className={`max-w-6xl mx-auto px-4 sm:px-6 ${isScrolled ? "py-2.5" : "py-3.5"}`}>
        <div className="flex items-center justify-between">
          {/* Official Logo on Clean White Surface - No Dark Backgrounds */}
          <div className="flex items-center gap-3">
            <div className="relative w-12 h-12 sm:w-14 sm:h-14 flex-shrink-0">
              <Image
                src={siteConfig.logo}
                alt={siteConfig.legalName}
                fill
                className="object-contain"
                priority
              />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-lg sm:text-xl text-[#320853] tracking-tight">
                  {siteConfig.name}
                </span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C99726]" />
              </div>
              <span className="text-[11px] sm:text-xs text-[#6B7280] font-medium -mt-0.5">
                للدعاية والإعلان — المملكة العربية السعودية
              </span>
            </div>
          </div>

          {/* Direct Contact CTAs */}
          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="#portfolio"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#320853] bg-[#FAF2DC] hover:bg-[#F3E5C0] border border-[#E9D6A0] transition-colors"
              title="استعراض نماذج من أعمالنا"
            >
              <FolderKanban className="w-3.5 h-3.5 text-[#966F13]" />
              <span>نماذج من أعمالنا</span>
            </a>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackContact("WhatsApp", "Header CTA")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[#14532D] bg-[#DCFCE7] hover:bg-[#BBF7D0] transition-colors border border-[#86EFAC]/60"
              title="واتساب مباشر"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span className="hidden xs:inline">واتساب مباشر</span>
              <span className="xs:hidden">واتساب</span>
            </a>

            <a
              href="#lead-form"
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-gradient-to-r from-[#56138A] to-[#320853] hover:from-[#440D6E] hover:to-[#220438] shadow-[0_4px_14px_rgba(86,19,138,0.25)] transition-all transform active:scale-[0.98]"
            >
              <span>احجز بـ {minWebsitePrice.toLocaleString("en-US")} ر.س</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}


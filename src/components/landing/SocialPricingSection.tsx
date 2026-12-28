"use client";

import React from "react";
import { siteConfig } from "@/config/site";
import { usePackages } from "@/components/landing/PackagesContext";
import { trackContact } from "@/lib/metaPixel";
import {
  Check,
  ArrowLeft,
  MessageCircle,
  Megaphone,
  Calendar,
} from "lucide-react";

interface SocialPricingSectionProps {
  onSelectPackage?: (pkgId: string) => void;
}

export function SocialPricingSection({
  onSelectPackage,
}: SocialPricingSectionProps) {
  const { socialPackages } = usePackages();

  const handleSelect = (pkgId: string) => {
    if (onSelectPackage) {
      onSelectPackage(pkgId);
    }
    const formEl = document.getElementById("lead-form");
    if (formEl) {
      formEl.scrollIntoView({ behavior: "smooth" });
      window.dispatchEvent(
        new CustomEvent("rowad:selectPackage", { detail: { packageId: pkgId } })
      );
    }
  };

  const getWhatsAppLink = (pkgName: string) => {
    const text = siteConfig.whatsappMessages.packageInquiry(pkgName);
    return `https://wa.me/${siteConfig.contact.whatsapp.replace(
      /[^0-9]/g,
      ""
    )}?text=${encodeURIComponent(text)}`;
  };

  if (socialPackages.length === 0) return null;

  return (
    <section
      id="social-pricing"
      className="py-14 sm:py-20 bg-[#FAF9FC] relative overflow-hidden border-t border-[#ECE8F2]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FAF2DC] border border-[#E9D6A0] text-[#966F13] text-xs font-bold mb-3">
            <Megaphone className="w-3.5 h-3.5 text-[#C99726]" />
            <span>خصم 40% على كل باقات التسويق الرقمي</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#15101E] tracking-tight">
            باقات التسويق الرقمي والسوشيال ميديا
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#4B5563]">
            نختار منصة حملتك الإعلانية حسب طبيعة نشاطك وجمهورك لتحقيق أعلى انتشار ومبيعات.
          </p>
        </div>

        {/* 3 Social Packages Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch">
          {socialPackages.map((pkg) => {
            const isFeatured = pkg.isRecommended;

            return (
              <div
                key={pkg.id}
                className={`relative rounded-3xl transition-all duration-200 flex flex-col justify-between ${
                  isFeatured
                    ? "bg-gradient-to-b from-[#FAF2DC] via-white to-white border-2 border-[#C99726] shadow-[0_18px_40px_rgba(201,151,38,0.18)] lg:-translate-y-2 z-20"
                    : "bg-white border border-[#ECE8F2] shadow-xs hover:border-[#56138A]/40 hover:shadow-md z-10"
                }`}
              >
                {isFeatured && (
                  <div className="absolute -top-3.5 right-1/2 translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-[#56138A] to-[#320853] text-white text-[11px] font-black shadow-sm whitespace-nowrap">
                    {pkg.badge || "الباقة الذهبية • خصم 40%"}
                  </div>
                )}

                <div className={`p-6 sm:p-7 ${isFeatured ? "pt-8" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xl font-black text-[#15101E]">
                        {pkg.name}
                      </h3>
                      <p className="text-xs text-[#6B7280] mt-1 font-medium">
                        {pkg.targetAudience}
                      </p>
                    </div>
                    {!isFeatured && pkg.badge && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF2DC] text-[#966F13] border border-[#E9D6A0]">
                        {pkg.badge}
                      </span>
                    )}
                  </div>

                  {/* Price */}
                  <div className="mt-5 flex items-baseline gap-2">
                    <span
                      className={`text-4xl font-black ${
                        isFeatured ? "text-[#320853]" : "text-[#56138A]"
                      }`}
                    >
                      {pkg.price.toLocaleString("en-US")}
                    </span>
                    <span className="text-base font-bold text-[#15101E]">
                      {pkg.currency}
                    </span>
                    {pkg.originalPrice && (
                      <span className="text-sm text-gray-400 line-through mr-1">
                        {pkg.originalPrice.toLocaleString("en-US")}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B7280] mt-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#C99726]" />
                    <span>{pkg.deliveryDays}</span>
                  </p>

                  <p className="mt-4 text-xs text-[#4B5563] leading-relaxed pb-4 border-b border-[#ECE8F2]">
                    {pkg.description}
                  </p>

                  <ul className="mt-4 space-y-2.5">
                    {pkg.features.map((feat, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-xs text-[#15101E]"
                      >
                        <Check
                          className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                            isFeatured ? "text-[#C99726]" : "text-[#56138A]"
                          }`}
                        />
                        <span className="leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Card Actions */}
                <div className="p-6 sm:p-7 pt-2 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => handleSelect(pkg.id)}
                    className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                      isFeatured
                        ? "bg-gradient-to-r from-[#56138A] to-[#320853] text-white shadow-md hover:from-[#430B6E] hover:to-[#200435]"
                        : "bg-[#F5EEFA] text-[#56138A] hover:bg-[#56138A] hover:text-white border border-[#E4D1F5]"
                    }`}
                  >
                    <span>اطلب {pkg.name}</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <a
                    href={getWhatsAppLink(pkg.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackContact("WhatsApp", `Social Package: ${pkg.name}`)
                    }
                    className="w-full py-2.5 px-3 rounded-xl font-medium text-xs text-[#14532D] bg-[#DCFCE7] hover:bg-[#BBF7D0] border border-[#86EFAC]/70 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>استفسر عبر واتساب</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
